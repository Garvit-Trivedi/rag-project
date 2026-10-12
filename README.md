# 🛡️Rag - Project

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.116-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![LangGraph](https://img.shields.io/badge/LangGraph-1.1-FF4F00?logo=langchain&logoColor=white)](https://github.com/langchain-ai/langgraph)
[![Pinecone](https://img.shields.io/badge/Pinecone-Serverless-000000?logo=pinecone&logoColor=white)](https://www.pinecone.io/)
[![Groq](https://img.shields.io/badge/Groq-Free%20Tier-F55036?logo=groq&logoColor=white)](https://groq.com/)
[![HuggingFace](https://img.shields.io/badge/HuggingFace-MiniLM--L6--v2-FFD21E?logo=huggingface&logoColor=black)](https://huggingface.co/)
[![Tavily](https://img.shields.io/badge/Tavily-Web%20Search-4285F4?logo=google&logoColor=white)](https://tavily.com/)

An enterprise-ready, autonomous IT Support Copilot powered by **LangGraph**, **FastAPI**, **Pinecone**, and **Groq**. 

This application implements a **self-corrective, agentic Retrieval-Augmented Generation (RAG)** pipeline: it prioritizes internal company knowledge bases, actively evaluates evidence relevance, falls back to external web search when internal documentation is insufficient, and generates hallucination-free, verified responses with citations.

---

## 🌟 Key Features

- **🧠 Agentic LangGraph State Machine:** Multi-step autonomous execution graph (Route → Retrieve → Grade → Web Search Fallback → Rewrite/Retry → Grounded Generation).
- **🔒 Private Knowledge First:** Queries internal runbooks, VPN configurations, and company policies before considering external sources.
- **🌐 Autonomous Web Search Fallback:** Intelligently triggers external vendor searches (via Tavily) when internal knowledge is absent or outdated.
- **⚡ 100% Free-Tier Architecture:** Built with **Groq** (free ultra-fast LLM inference) and **local HuggingFace embeddings** (`all-MiniLM-L6-v2`), eliminating the need for paid OpenAI credits.
- **💻 Modern Glassmorphism UI:** Dark-mode interface featuring animated reasoning loaders, real-time LangGraph step visualizers, markdown rendering, and evidence citations.
- **📄 Live Document Ingestion:** Upload PDF, DOCX, TXT, or Markdown files directly from the UI or API to chunk, embed, and index into Pinecone on the fly.
- **📊 SQLite Audit Logging:** Complete audit trail tracking every query, route decision, retrieval confidence, and trace step.

---

## 🔄 Agentic Workflow Architecture

The copilot uses **LangGraph** to model support decisions as a state machine rather than a simple linear prompt chain.

```
                             User Question
                                   │
                                   ▼
                        ┌─────────────────────┐
                        │   1. Route Question  │
                        └──────────┬──────────┘
                                   │
                ┌──────────────────┴──────────────────┐
                │ (Internal IT Query)                 │ (General / Greeting)
                ▼                                     ▼
   ┌───────────────────────────┐            ┌────────────────────┐
   │ 2. Retrieve Private KB     │            │   Direct Response  │
   │    (Pinecone Vector DB)   │            └────────────────────┘
   └────────────┬──────────────┘
                │
                ▼
   ┌───────────────────────────┐
   │ 3. Grade Evidence (LLM)   │
   └────────────┬──────────────┘
                │
        ┌───────┴────────────────────────┐
        │                                │
 (Evidence GOOD)                  (Evidence WEAK)
        │                                │
        │                                ▼
        │                   ┌───────────────────────────┐
        │                   │ 4. Fallback Web Search    │
        │                   │    (Tavily External API)  │
        │                   └────────────┬──────────────┘
        │                                │
        │                                ▼
        │                   ┌───────────────────────────┐
        │                   │ 5. Rewrite & Retry Query  │
        │                   └────────────┬──────────────┘
        │                                │
        └────────────────┬───────────────┘
                         │
                         ▼
            ┌───────────────────────────┐
            │ 6. Grounded Generation    │
            │    (Grounded + Citations) │
            └────────────┬──────────────┘
                         │
                         ▼
                 Verified IT Answer
```

### Detailed Node Breakdown

1. **Route Question (`route_question`):**  
   Analyzes incoming query intent. Determines whether to route into the vector retrieval graph or respond immediately to greetings/out-of-scope queries.
2. **Retrieve Private KB (`retrieve_private_kb`):**  
   Embeds the question locally using HuggingFace `all-MiniLM-L6-v2` and queries the Pinecone vector database for top-k relevant document chunks.
3. **Grade Evidence (`grade_evidence`):**  
   Evaluates retrieved chunks for relevance, completeness, and confidence. Filters out low-signal noise.
4. **Fallback Web Search (`fallback_web_search`):**  
   If internal evidence is missing or graded `WEAK`, queries external live web indices via Tavily (e.g., vendor status pages, Microsoft 365 outages, software bug reports).
5. **Rewrite Query (`rewrite_query`):**  
   Optimizes search phrasing to maximize retrieval yield if initial passes yield low-confidence results.
6. **Grounded Generation (`generate_grounded_answer`):**  
   Synthesizes a response strictly anchored to verified evidence, attributing sources (`private_kb` or `web_search`) and listing exact citations.

---

## 🛠️ Technology Stack

The project is built on an enterprise-grade, asynchronous architecture designed for 100% free-tier operation, zero vector licensing fees, and sub-second agentic decision loops.

> 📖 **Deep Dive Available:** For a detailed breakdown of each technology's responsibility, inner workings, and architectural rationale, see the dedicated guide: **[TECH_STACK.md](TECH_STACK.md)**.

### Comprehensive Stack Breakdown

| Architectural Layer | Technology / Tool | Version / Spec | Role in Application |
| :--- | :--- | :--- | :--- |
| **Agentic State Machine** | [LangGraph](https://github.com/langchain-ai/langgraph) | `1.1.10` | Cyclic multi-node state graph (routing, grading, retrying, generating) |
| **Core AI Orchestration** | [LangChain Core](https://github.com/langchain-ai/langchain) | `1.6.1` | Runnables, unified LLM abstractions, prompt templating, output parsers |
| **LLM Inference (Primary)** | [Groq Cloud](https://groq.com) | `groq >= 0.37.0` | Ultra-fast LPU inference (`openai/gpt-oss-20b` or `llama-3.3-70b`) |
| **LLM Integration Layer** | `langchain-groq` | `>= 1.1.0` | LangChain chat model wrapper for Groq API |
| **Alternative LLM** | `openai` / `langchain-openai` | `3.3.1` / `1.6.0` | Configurable enterprise fallback LLM engine |
| **Vector Database** | [Pinecone Serverless](https://www.pinecone.io) | `pinecone 7.3.0` | Managed cloud vector database for enterprise IT documents |
| **Vectorstore Wrapper** | `langchain-pinecone` | `0.2.13` | Vectorstore similarity search and filtering integration |
| **Text Embeddings (Local)** | [HuggingFace Sentence Transformers](https://huggingface.co) | `sentence-transformers >= 6.0.0` | Local `all-MiniLM-L6-v2` (384-dimensional dense vectors, zero API cost) |
| **Embeddings Wrapper** | `langchain-huggingface` | `>= 1.2.0` | Direct LangChain integration with local PyTorch/transformers models |
| **External Web Search** | [Tavily Search API](https://tavily.com) | `langchain-tavily 0.2.18` | Search engine for real-time vendor incidents and external IT bugs |
| **REST Web API Framework** | [FastAPI](https://fastapi.tiangolo.com) | `0.116.1` | Asynchronous ASGI web framework powering `/api/chat` and `/api/ingest` |
| **ASGI Web Server** | [Uvicorn](https://www.uvicorn.org) | `uvicorn[standard] 0.35.0` | High-performance ASGI production server |
| **Data Validation & Settings** | [Pydantic Settings](https://docs.pydantic.dev/) | `2.10.1` | Strongly typed environment variable loading and validation |
| **Document Loaders & Parsers** | `pypdf`, `python-docx` | `pypdf 6.16.2`, `python-docx 1.2.0` | Ingests PDF, Microsoft Word DOCX, Markdown, and TXT files |
| **Text Chunking Pipeline** | `langchain-text-splitters` | `1.1.2` | Recursive character text splitting (configurable chunk size and overlap) |
| **User Interface Frontend** | Vanilla HTML5 / CSS3 / ES6+ JS | Native | Modern glassmorphic dark theme, no bulky node_modules dependencies |
| **Markdown Parser** | [Marked.js](https://marked.js.org/) | `12.0.1` | Formats LLM responses with bold headers, ordered steps, tables, and code tags |
| **Audit & Telemetry DB** | SQLite3 | Native Python stdlib | Persistent structured logs of queries, routing decisions, and execution traces |
| **Containerization** | Docker | Linux / Debian Slim | Container packaging for reproducible cloud and local deployments |

---

## 📋 Prerequisites & Free API Keys

You need **3 free API keys** to run this project:

1. **Groq API Key (Free LLM):**  
   Sign up at [console.groq.com](https://console.groq.com) → API Keys → Create Key.
2. **Pinecone API Key (Free Vector DB):**  
   Sign up at [pinecone.io](https://www.pinecone.io) → API Keys → Create Key.
3. **Tavily API Key (Free Web Search):**  
   Sign up at [tavily.com](https://tavily.com) → API Keys → Copy Key.

---

## 🚀 Quickstart: Running Locally

### 1. Clone or Open the Repository
```bash
git clone https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
cd Enterprise-IT-Support-Agentic-RAG-Copilot
```

### 2. Set Up a Python Virtual Environment
```bash
# Create virtual environment (Python 3.10, 3.11, or 3.12 recommended)
python3 -m venv venv

# Activate virtual environment
# On Linux / macOS:
source venv/bin/activate
# On Windows:
venv\Scripts\activate
```

### 3. Install Dependencies
```bash
pip install --upgrade pip
pip install -r requirements.txt
```

### 4. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Open `.env` in an editor and enter your credentials:
```env
# Server
APP_NAME=Enterprise IT Support Agentic RAG Copilot
PORT=8000
ADMIN_API_KEY=admin123

# LLM Provider (Groq Free Tier)
LLM_PROVIDER=groq
GROQ_API_KEY=gsk_your_groq_api_key_here
GROQ_MODEL=openai/gpt-oss-20b

# Vectorstore & Local Embeddings (Pinecone)
PINECONE_API_KEY=pcsk_your_pinecone_api_key_here
PINECONE_INDEX_NAME=enterprise-it-kb
PINECONE_CLOUD=aws
PINECONE_REGION=us-east-1
PINECONE_NAMESPACE=default
EMBEDDING_MODEL=all-minilm-l6-v2

# Web Search Fallback (Tavily)
TAVILY_API_KEY=tvly-your_tavily_api_key_here
```

### 5. Ingest the Sample Knowledge Base
Before starting the app, index the provided sample IT documents into your Pinecone index:
```bash
python ingest_sample_kb.py
```
*Output will confirm 5 document chunks indexed into Pinecone (`company_it_handbook.md`).*

### 6. Run the Application
```bash
python run.py
```
*The server will start on [http://127.0.0.1:8000](http://127.0.0.1:8000).*

---

## 🖥️ Using the Copilot

Open your browser to:
👉 **`http://127.0.0.1:8000`**

### Sample Scenarios to Test

1. **Private Company Knowledge (Internal Route):**
   - Click: *"How do I connect to the company VPN?"*
   - **Trace:** Routed to KB ➔ Pinecone retrieval ➔ Evidence graded `GOOD` ➔ Grounded generation.
   - **Source:** `PRIVATE_KB` (`company_it_handbook.md`).

2. **Internal Policy Query:**
   - Click: *"What is our password reset policy?"*
   - **Trace:** Retrieves internal IT handbook policy directly from Pinecone.

3. **External Web Fallback (Live Vendor Search):**
   - Click: *"What is the latest Microsoft Teams outage guidance?"*
   - **Trace:** Internal search finds weak evidence ➔ Triggers Tavily Web Search ➔ Grounded answer synthesized from live vendor status.
   - **Source:** `WEB_SEARCH`.

---

## 📁 Repository Structure

```
├── app/
│   ├── api/
│   │   └── routes.py            # FastAPI endpoints (/api/chat, /api/ingest, /health)
│   ├── core/
│   │   └── config.py            # Pydantic environment configuration
│   ├── rag/
│   │   ├── state.py             # LangGraph AgentState schema
│   │   ├── vectorstore.py       # Pinecone connection & HuggingFace embedding factory
│   │   └── workflow.py          # LangGraph state machine workflow nodes & edges
│   ├── services/
│   │   ├── audit.py             # SQLite audit trail service
│   │   └── ingestion.py         # Document parsing (PDF, DOCX, MD, TXT) & chunking
│   └── main.py                  # FastAPI app factory
├── data/
│   └── sample_kb/
│       └── company_it_handbook.md # Sample enterprise IT handbook
├── static/
│   ├── css/
│   │   └── style.css            # Dark glassmorphic design system
│   └── js/
│       └── app.js               # Frontend application logic & markdown parser
├── templates/
│   └── index.html               # Main user interface template
├── .env.example                 # Environment configuration template
├── .gitignore                   # Ignored files (secrets, venv, databases)
├── Dockerfile                   # Docker container buildfile
├── ingest_sample_kb.py          # Script to index sample documents into Pinecone
├── requirements.txt             # Python dependencies
└── run.py                       # Server entry point
```

---

## 📡 Interactive API Documentation & Testing

This project provides **contract-driven OpenAPI 3.1 specifications** and includes **modern Postman alternatives** built directly into the codebase:

> 📖 **Full Guide & Resume Templates:** For cloud deployment tutorials (Render, Hugging Face Spaces) and resume bullet points, see **[DEPLOYMENT_AND_API_DOCS.md](DEPLOYMENT_AND_API_DOCS.md)**.

### 🌟 4 Ways to Test & Inspect the API

| Method | Type | URL / Path | Why Use It |
| :--- | :--- | :--- | :--- |
| **Scalar API Reference** | In-Browser Interactive Client | [`/scalar`](http://127.0.0.1:8000/scalar) | Modern Postman alternative! Live interactive requests + code snippets in Python, cURL, JS, Go. |
| **Bruno Collections** | Git-Native API Client | [`/bruno`](bruno/) | Open-source Postman alternative. Request files (`.bru`) are stored directly in Git for version-controlled testing. |
| **Swagger UI** | OpenAPI 3.1 Explorer | [`/docs`](http://127.0.0.1:8000/docs) | Standard enterprise REST API tester auto-generated from Pydantic schemas. |
| **Postman Collection** | Exported JSON File | [`docs/postman_collection.json`](docs/postman_collection.json) | Importable into Postman, Insomnia, or [Hoppscotch](https://hoppscotch.io) with 1 click. |

---

### Core Endpoints

#### 1. Chat with Copilot
```bash
POST /api/chat
Content-Type: application/json

{
  "question": "How do I connect to the company VPN?"
}
```

**Response (OpenAPI 3.1 Typed Schema):**
```json
{
  "answer": "1. Install NovaSecure VPN from the Software Portal...\n2. Sign in with your company email...",
  "source_used": "private_kb",
  "citations": [
    { "title": "company_it_handbook.md", "url": null }
  ],
  "trace": [
    "Router -> KB",
    "Private KB retrieval -> 4 chunks",
    "KB evidence grade -> GOOD",
    "Answer generation -> PRIVATE_KB"
  ],
  "rewritten_query": "How do I connect to the company VPN?"
}
```

#### 2. Ingest New Enterprise Document
```bash
POST /api/ingest
Header: X-Admin-Key: <ADMIN_API_KEY>
Form-Data: file=@company_it_handbook.md
```

#### 3. Health & Liveness Probe
```bash
GET /api/health
```

---

## 🐳 Cloud & Container Deployment

### 1. Docker Compose (1-Command Local or VPS Deploy)
```bash
# Build and run containerized stack in background
docker compose up --build -d

# View container logs
docker compose logs -f

# Verify service health
curl http://localhost:8000/api/health
```

### 2. Render.com (1-Click Free Cloud Web Service)
This repository includes a turnkey **`render.yaml`** blueprint:
1. Push this repository to GitHub.
2. Sign in to [Render.com](https://render.com) and click **New +** → **Web Service** → Connect your repository.
3. Render automatically detects `Dockerfile` and `render.yaml`.
4. Enter your `GROQ_API_KEY`, `PINECONE_API_KEY`, and `TAVILY_API_KEY` under Environment Variables.
5. Click **Deploy** to receive your live HTTPS public URL (`https://<your-app>.onrender.com`).

### 3. Hugging Face Spaces (100% Free AI Hosting)
1. Create a new Space on [Hugging Face Spaces](https://huggingface.co/spaces) (SDK: **Docker** → Blank).
2. Set repository secrets for `GROQ_API_KEY`, `PINECONE_API_KEY`, and `TAVILY_API_KEY`.
3. Push this repo to your Hugging Face Space Git remote for instant deployment.

---



