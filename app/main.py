import time
from pathlib import Path
from fastapi import FastAPI, Request
from starlette.middleware.base import BaseHTTPMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from app.api.routes import router
from app.core.config import get_settings, BASE_DIR
from app.core.logging import configure_logging
from app.services.audit import init_db


configure_logging()
settings = get_settings()
init_db()


OPENAPI_TAGS = [
    {
        "name": "Agentic Chat",
        "description": "Multi-hop agentic LangGraph workflow querying private Pinecone KB with Tavily web search fallback.",
    },
    {
        "name": "Knowledge Ingestion",
        "description": "Upload, parse (PDF, DOCX, MD, TXT), chunk, and embed enterprise documents into Pinecone.",
    },
    {
        "name": "System & Health",
        "description": "Service health probes and runtime diagnostics.",
    },
]

app = FastAPI(
    title=settings.app_name,
    version="1.2.0",
    description="""
# 🛡️ Enterprise IT Support Agentic RAG Copilot API

Autonomous, self-corrective Retrieval-Augmented Generation (RAG) service.

### Key Capabilities:
- **Routing & State Machine**: LangGraph evaluates intent to determine KB retrieval, direct answers, or vendor search.
- **Evidence Grading**: LLM verifies retrieval relevance before generating answers.
- **Tavily Fallback**: Live vendor search when internal documentation is incomplete.
- **Interactive Documentation**: Test endpoints directly via **Scalar API Reference** (`/scalar`) or **Swagger UI** (`/docs`).
- **Version-Controlled Tests**: Includes **Bruno** (`/bruno`) and **Postman** collection exports.
""",
    openapi_tags=OPENAPI_TAGS,
    docs_url="/docs",
    redoc_url="/redoc",
)

# ---------------------------------------------------------------------------
# No-cache middleware for static assets (prevents stale CSS/JS on deploy)
# ---------------------------------------------------------------------------
class NoCacheStaticMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        response = await call_next(request)
        if request.url.path.startswith("/static/"):
            response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
            response.headers["Pragma"] = "no-cache"
            response.headers["Expires"] = "0"
        return response

app.add_middleware(NoCacheStaticMiddleware)
app.include_router(router)
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))

# Timestamp used for cache-busting static file URLs
_CACHE_BUST = str(int(time.time()))


@app.get("/", response_class=HTMLResponse, include_in_schema=False)
def home(request: Request):
    return templates.TemplateResponse("index.html", {
        "request": request,
        "app_name": settings.app_name,
        "cache_bust": _CACHE_BUST,
    })


@app.get("/scalar", include_in_schema=False, response_class=HTMLResponse)
@app.get("/docs/scalar", include_in_schema=False, response_class=HTMLResponse)
def scalar_api_reference():
    """Interactive Postman-alternative API documentation powered by Scalar."""
    return HTMLResponse(content=f"""<!doctype html>
<html>
  <head>
    <title>{settings.app_name} - Scalar API Reference</title>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body {{ margin: 0; background: #0c1017; }}
    </style>
  </head>
  <body>
    <script
      id="api-reference"
      data-url="/openapi.json"
      data-configuration='{{"theme": "purple", "darkMode": true, "layout": "modern"}}'
      src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>
""")
