from pathlib import Path
from typing import Optional, List
from fastapi import APIRouter, UploadFile, File, HTTPException, Header
from pydantic import BaseModel, Field
from app.core.config import get_settings
from app.rag.workflow import ask
from app.rag.vectorstore import add_documents 
from app.services.ingestion import load_file, chunk_documents, SUPPORTED
from app.services.audit import write_audit

router = APIRouter(prefix="/api")
settings = get_settings()


class HealthResponse(BaseModel):
    status: str = Field(..., description="Service operational status", example="ok")
    service: str = Field(..., description="Application name", example="Enterprise IT Support Agentic RAG Copilot")
    version: str = Field("1.2.0", description="API version", example="1.2.0")


class ChatRequest(BaseModel):
    question: str = Field(
        ...,
        min_length=2,
        max_length=3000,
        description="User query or IT issue prompt",
        example="How do I connect to the company VPN?",
    )


class CitationItem(BaseModel):
    title: str = Field(..., description="Source document or web page title", example="company_it_handbook.md")
    url: Optional[str] = Field(None, description="Direct URL if web source, null if private file", example=None)


class ChatResponse(BaseModel):
    answer: str = Field(..., description="Grounded, verified IT support answer")
    source_used: str = Field(..., description="Origin of evidence: 'private_kb' or 'web_search'", example="private_kb")
    trace: List[str] = Field(
        default_factory=list,
        description="Ordered list of LangGraph state machine node execution events",
        example=[
            "Router -> KB",
            "Private KB retrieval -> 4 chunks",
            "KB evidence grade -> GOOD",
            "Answer generation -> PRIVATE_KB",
        ],
    )
    citations: List[CitationItem] = Field(
        default_factory=list,
        description="List of verified citations backing the answer",
    )
    rewritten_query: str = Field(
        ...,
        description="The refined or rewritten query used for search retrieval",
        example="How do I connect to the company VPN?",
    )


class IngestResponse(BaseModel):
    message: str = Field(..., description="Status message", example="Document indexed")
    file: str = Field(..., description="Ingested filename", example="it_policy_2026.pdf")
    chunks: int = Field(..., description="Number of text chunks created", example=6)
    ids_created: int = Field(..., description="Number of vector records stored into Pinecone", example=6)


@router.get(
    "/health",
    response_model=HealthResponse,
    tags=["System & Health"],
    summary="Health Check Probe",
    description="Returns the runtime status and service metadata for load balancers and container health checks.",
)
def health():
    return {"status": "ok", "service": settings.app_name, "version": "1.2.0"}


@router.post(
    "/chat",
    response_model=ChatResponse,
    tags=["Agentic Chat"],
    summary="Execute Agentic RAG Query",
    description="Submits a query to the LangGraph state machine. The agent routes the intent, retrieves from Pinecone, grades evidence relevance, falls back to Tavily web search if needed, and synthesizes a grounded answer.",
)
def chat(payload: ChatRequest):
    try:
        result = ask(payload.question)
        write_audit(payload.question, result["source_used"], result.get("trace", []))

        return {
            "answer": result["answer"],
            "source_used": result["source_used"],
            "trace": result.get("trace", []),
            "citations": result.get("citations", []),
            "rewritten_query": result.get("current_query", payload.question),
        }

    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post(
    "/ingest",
    response_model=IngestResponse,
    tags=["Knowledge Ingestion"],
    summary="Upload & Index Document",
    description="Uploads a PDF, DOCX, TXT, or Markdown document. Parses text, chunks recursively, generates embeddings, and upserts dense vector records into the Pinecone serverless index.",
)
async def ingest(file: UploadFile = File(...), x_admin_key: str = Header(default="")):
    if x_admin_key != settings.admin_api_key:
        raise HTTPException(status_code=401, detail="Invalid admin key")
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in SUPPORTED:
        raise HTTPException(status_code=400, detail=f"Supported formats: {', '.join(sorted(SUPPORTED))}")
    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    dest = upload_dir / Path(file.filename).name
    dest.write_bytes(await file.read())
    docs = load_file(dest)
    chunks = chunk_documents(docs)
    ids = add_documents(chunks)
    return {"message": "Document indexed", "file": dest.name, "chunks": len(chunks), "ids_created": len(ids)}

