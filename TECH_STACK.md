# 🛠️ Tech Stack Architecture & Deep Dive Guide

> **Enterprise IT Support Agentic RAG Copilot**  
> Comprehensive technical documentation explaining each technology in the stack, its specific responsibilities, why it was chosen, and how all components interact to deliver a self-corrective, zero-cost, enterprise-grade AI system.

---

## 📑 Table of Contents

1. [High-Level Architecture Diagram](#-high-level-architecture-diagram)
2. [Tech Stack Summary Matrix](#-tech-stack-summary-matrix)
3. [Deep Dive: Technology by Technology](#-deep-dive-technology-by-technology)
   - [1. LangGraph — Agentic State Machine](#1-langgraph--agentic-state-machine)
   - [2. LangChain Ecosystem — Orchestration & Abstractions](#2-langchain-ecosystem--orchestration--abstractions)
   - [3. Groq Cloud — Ultra-Fast Free-Tier LLM Inference](#3-groq-cloud--ultra-fast-free-tier-llm-inference)
   - [4. Pinecone Serverless — Cloud Vector Database](#4-pinecone-serverless--cloud-vector-database)
   - [5. HuggingFace Sentence-Transformers — Local Embeddings](#5-huggingface-sentence-transformers--local-embeddings)
   - [6. Tavily Search API — AI-Native Web Search Fallback](#6-tavily-search-api--ai-native-web-search-fallback)
   - [7. FastAPI & Uvicorn — High-Performance Asynchronous Backend](#7-fastapi--uvicorn--high-performance-asynchronous-backend)
   - [8. Pydantic & Pydantic-Settings — Data Validation & Configuration](#8-pydantic--pydantic-settings--data-validation--configuration)
   - [9. Document Loaders & Splitters — PDF, Word & Markdown Ingestion](#9-document-loaders--splitters--pdf-word--markdown-ingestion)
   - [10. SQLite3 — Structured Telemetry & Audit Logging](#10-sqlite3--structured-telemetry--audit-logging)
   - [11. Modern Vanilla Frontend — Glassmorphic Dark UI & Marked.js](#11-modern-vanilla-frontend--glassmorphic-dark-ui--markedjs)
   - [12. Docker — Containerization & Reproducible Deployment](#12-docker--containerization--reproducible-deployment)
4. [End-to-End Data Flow: How the Stack Works Together](#-end-to-end-data-flow-how-the-stack-works-together)
5. [Key Architectural Advantages](#-key-architectural-advantages)

---

## 📐 High-Level Architecture Diagram

The diagram below illustrates how each technology in the stack operates across the client, backend, vector store, search engine, and inference layers:

```mermaid
flowchart TB
    subgraph Client["💻 Client Layer (Browser)"]
        UI["Vanilla HTML5 / CSS3 / ES6 JS"]
        Marked["Marked.js (Markdown Renderer)"]
    end

    subgraph Backend["⚡ Backend API Layer (FastAPI & Uvicorn)"]
        API["FastAPI Endpoints (/api/chat, /api/ingest)"]
        Config["Pydantic Settings & Config"]
        Audit["SQLite3 Audit Logger (data/audit.db)"]
    end

    subgraph Orchestration["🧠 Agentic State Machine (LangGraph)"]
        Router["Route Question (Intent Classification)"]
        Retriever["Retrieve Private KB"]
        Grader["Grade Evidence (LLM Evaluator)"]
        WebFallback["External Fallback (Tavily)"]
        Rewriter["Query Rewriter & Retry"]
        Generator["Grounded Answer Generation"]
    end

    subgraph Storage["🗄️ Vector & Storage Layer"]
        HF["Local HuggingFace all-MiniLM-L6-v2 (384d)"]
        Pinecone["Pinecone Serverless Index (AWS us-east-1)"]
    end

    subgraph External["🌐 External AI & Web Services"]
        Groq["Groq Cloud LPU (openai/gpt-oss-20b or Llama 3.3)"]
        Tavily["Tavily Search API (Live Vendor Outages)"]
        OpenAI["OpenAI API (Optional Fallback LLM)"]
    end

    UI -->|"HTTP POST /api/chat"| API
    API --> Config
    API -->|"invoke(question)"| Orchestration
    Orchestration -->|"Write trace & metrics"| Audit

    Router -->|"Structured JSON"| Groq
    Retriever -->|"Encode Query (384d)"| HF
    HF -->|"Cosine Similarity Query"| Pinecone
    Pinecone -->|"Top-k Chunks"| Retriever

    Grader -->|"Evaluate Relevance"| Groq
    Grader -.->|"If WEAK"| WebFallback
    WebFallback -->|"Real-time Web Search"| Tavily
    Rewriter -->|"Keyword Enrichment"| Groq
    Generator -->|"Strict Grounded Prompt"| Groq

    Generator -->|"Verified Answer + Citations"| API
    API -->|"JSON Response with Trace"| UI
    UI --> Marked
```

---

## 📊 Tech Stack Summary Matrix

| Technology | Category | Version / Spec | Primary Responsibility in This Project |
| :--- | :--- | :--- | :--- |
| **LangGraph** | Agentic AI Framework | `1.1.10` | Implements cyclic state graph with routing, self-correction, retries, and fallback decisions. |
| **LangChain Core** | AI Orchestration | `1.6.1` | Provides unified document structures, prompt templates, output parsers, and runnables. |
| **Groq Cloud** | LLM Inference | `groq >= 0.37.0` | Ultra-fast LPU inference (`openai/gpt-oss-20b` or `llama-3.3-70b`) powering all reasoning nodes on a 100% free tier. |
| **Pinecone** | Vector Database | `pinecone 7.3.0` | Cloud-hosted serverless vector store for indexing and retrieving company IT documentation chunks via cosine similarity. |
| **Sentence-Transformers** | Text Embeddings | `sentence-transformers >= 6.0` | Locally generates 384-dimensional dense vector embeddings (`all-MiniLM-L6-v2`) without API fees or data egress. |
| **Tavily Search API** | Web Search | `langchain-tavily 0.2.18` | AI-optimized web search engine queried when private knowledge base documents are missing or insufficient. |
| **FastAPI** | REST API Framework | `0.116.1` | Asynchronous Python web framework handling HTTP routing, request parsing, and response streaming. |
| **Uvicorn** | ASGI Web Server | `0.35.0` | Production ASGI web server running FastAPI asynchronously with event-loop performance. |
| **Pydantic Settings** | Configuration | `2.10.1` | Strongly typed validation of `.env` variables (API keys, index names, model parameters). |
| **PyPDF & python-docx** | Document Parsing | `pypdf 6.16`, `docx 1.2` | Extracts text and structure from uploaded company PDFs, Word documents, Markdown, and text files. |
| **SQLite3** | Audit Database | Built-in (Python 3.10+) | Stores persistent audit records of every user query, routing outcome, retrieval grade, and execution trace. |
| **Vanilla HTML5/CSS/JS** | User Interface | Native Web Standards | High-performance glassmorphic dark interface with real-time agent trace visualization and zero Node.js dependencies. |
| **Marked.js** | Markdown Parser | `12.0.1` | Converts Markdown responses from the LLM (headers, code snippets, lists) into styled HTML elements. |
| **Docker** | Containerization | Debian-slim base | Bundles application, libraries, and runtime environment into an immutable, deployable container. |

---

## 🔍 Deep Dive: Technology by Technology

### 1. LangGraph — Agentic State Machine

#### What is it?
LangGraph is a library developed by LangChain for creating stateful, multi-actor applications with Large Language Models, modeled as graphs composed of **Nodes** (actions/computations) and **Edges** (conditional transitions).

#### What does it do in this project?
Unlike traditional RAG pipelines that execute a rigid linear flow (`Query ➔ Retrieve ➔ Generate`), this application uses LangGraph (`app/rag/workflow.py`) to build an **autonomous decision-making loop**:

1. **`route_question`**: Inspects user intent. Casual queries like *"Hi, how are you?"* bypass vector search entirely (`direct_answer`), saving database cycles and latency.
2. **`retrieve_kb`**: Queries Pinecone for relevant company knowledge.
3. **`grade_kb`**: Uses an LLM to evaluate if the retrieved chunks actually answer the question with high confidence.
4. **Conditional Branching (`after_kb`)**:
   - If evidence is **GOOD**: Routes directly to `generate_from_kb`.
   - If evidence is **WEAK**: Routes automatically to `search_web`.
5. **`search_web` & `grade_web`**: Queries Tavily for live external documentation, then grades external results.
6. **`rewrite_query`**: If initial searches return poor results, rewrites the question with enriched technical keywords and loops back to retry retrieval up to `max_retries`.
7. **`generate_from_kb` / `generate_from_web`**: Synthesizes the final grounded answer with verified source citations.

#### Why was it chosen?
- **Self-Correction:** Enables the copilot to detect bad or incomplete retrievals before generating an answer.
- **Cycle Support:** Standard DAG frameworks cannot loop back to retry; LangGraph natively supports cycles (`rewrite_query ➔ retrieve_kb`).
- **Complete Traceability:** Every node appends a step to `AgentState["trace"]`, enabling transparent auditing in the UI.

---

### 2. LangChain Ecosystem — Orchestration & Abstractions

#### What is it?
The LangChain ecosystem (`langchain-core`, `langchain-community`, `langchain-text-splitters`) provides standard interfaces for LLMs, prompts, vector stores, and document manipulation.

#### What does it do in this project?
- **Document Model (`Document`):** Standardizes extracted text chunks together with metadata (`source`, `page`, `chunk_id`).
- **Text Chunking (`RecursiveCharacterTextSplitter`):** Splits long IT runbooks into 900-character chunks with 120-character overlapping boundaries to preserve context across splits.
- **Structured Outputs:** Uses `.with_structured_output(..., method="json_mode")` to force LLM responses into strict Pydantic schemas (`RouteDecision`, `EvidenceGrade`), eliminating parsing failures.
- **Provider Swapping:** Provides uniform interfaces so switching between Groq and OpenAI requires changing only one environment variable without rewriting prompt logic.

---

### 3. Groq Cloud — Ultra-Fast Free-Tier LLM Inference

#### What is it?
Groq is a semiconductor and cloud provider that pioneered the **LPU™ (Language Processing Unit)**, a specialized chip designed specifically for high-speed LLM inference.

#### What does it do in this project?
Groq powers all cognitive operations across the LangGraph state machine:
- **Router Model:** Fast binary classification (`kb` vs. `direct`).
- **Evidence Grader:** High-speed evaluation of retrieved chunks against user intent.
- **Query Rewriter:** Technical query restructuring.
- **Grounded Generator:** Answer generation constrained strictly to provided context.

Default configured model: `openai/gpt-oss-20b` (or `llama-3.3-70b-versatile`).

#### Why was it chosen?
- **Zero Cost (Free Tier):** Provides generous free rate limits, eliminating the requirement for paid OpenAI API keys.
- **Sub-Second Latency:** Delivers inference speeds of **300–700 tokens per second**. Because an agentic workflow executes multiple LLM passes per question (routing, grading, generating), Groq keeps total response time under 1.5–2.5 seconds.

---

### 4. Pinecone Serverless — Cloud Vector Database

#### What is it?
Pinecone is a managed, cloud-native vector database engineered for fast vector similarity indexing and querying at scale.

#### What does it do in this project?
- **Vector Storage:** Stores numerical embeddings representing every chunk of company IT handbooks, VPN setups, password guidelines, and software policies.
- **Similarity Search:** When a user asks an IT question, Pinecone executes approximate nearest neighbor (ANN) search using **Cosine Similarity**:
  $$\text{Cosine Similarity} = \frac{\mathbf{A} \cdot \mathbf{B}}{\|\mathbf{A}\| \|\mathbf{B}\|}$$
- **Multi-Tenant Namespaces:** Uses namespaces (`company-it-kb`) to segregate documents cleanly.
- **Auto-Provisioning (`ensure_index`):** Automatically creates the required serverless index on AWS (`us-east-1`) with matching vector dimensions (384 for HuggingFace, 1536 for OpenAI) if it doesn't already exist.

#### Why was it chosen?
- **Serverless Architecture:** Eliminates infrastructure management and scaling concerns.
- **Free Tier Availability:** Offers a permanent free tier index.
- **Ultra-Low Search Latency:** Delivers query responses in under 25–40 milliseconds.

---

### 5. HuggingFace Sentence-Transformers — Local Embeddings

#### What is it?
Sentence-Transformers is a Python framework for state-of-the-art sentence and document embeddings using PyTorch and HuggingFace models.

#### What does it do in this project?
- **Model Used:** `all-MiniLM-L6-v2` (384 dimensions).
- **Execution:** Runs **100% locally on your machine** (via CPU or GPU) to convert text chunks and incoming queries into 384-dimensional dense vectors.
- **Integration:** Integrated seamlessly via `langchain-huggingface`.

#### Why was it chosen?
- **Zero API Ingestion Costs:** Traditional systems pay per token (e.g., OpenAI `text-embedding-3-small`). HuggingFace embeddings are free forever.
- **Data Privacy:** Sensitive internal enterprise documents are embedded locally in memory without uploading proprietary text to third-party embedding APIs.
- **Consistency:** Produces deterministic vector embeddings with high semantic quality for technical domain text.

---

### 6. Tavily Search API — AI-Native Web Search Fallback

#### What is it?
Tavily is a search engine built specifically for autonomous AI agents and LLM applications, filtering out ads, JavaScript bloat, and web clutter.

#### What does it do in this project?
- **Autonomous Fallback:** When a user asks about an issue not documented internally (e.g., *"Is Microsoft Teams down right now?"* or *"How to resolve Docker error 137?"*), the agent identifies that internal KB evidence is `WEAK` and activates Tavily.
- **Clean Content Extraction:** Returns structured snippets containing titles, direct source URLs, and relevant content paragraphs without needing raw HTML web scrapers.
- **Citation Attribution:** Supplies verified public URLs rendered in the UI citations tray.

#### Why was it chosen?
- Unlike generic Google or Bing search APIs, Tavily extracts the precise factual content required by LLMs.
- Generous free-tier allocation (1,000 free searches/month).

---

### 7. FastAPI & Uvicorn — High-Performance Asynchronous Backend

#### What is it?
- **FastAPI:** A modern, high-speed Python web framework based on standard Python type hints, Starlette, and Pydantic.
- **Uvicorn:** A lightning-fast ASGI (Asynchronous Server Gateway Interface) web server implementation.

#### What does it do in this project?
- **HTTP Routing (`app/api/routes.py`):**
  - `POST /api/chat`: Accepts user questions, executes the agent graph, records audit telemetry, and returns structured JSON responses.
  - `POST /api/ingest`: Multipart file upload endpoint that validates admin credentials (`X-Admin-Key`), saves files, and triggers the chunking/indexing pipeline.
  - `GET /api/health`: Health status endpoint for container monitoring.
  - `GET /`: Serves the main UI with server-rendered Jinja2 parameters.
- **Asynchronous Execution:** Handles concurrent user requests non-blockingly via Python's native `asyncio` event loop.

#### Why was it chosen?
- **Speed & Efficiency:** Among the fastest Python web frameworks available.
- **Automatic Documentation:** Auto-generates interactive Swagger UI docs at `/docs`.
- **Clean Separation of Concerns:** Decouples HTTP request/response handling from agent reasoning logic.

---

### 8. Pydantic & Pydantic-Settings — Data Validation & Configuration

#### What is it?
Pydantic is Python's leading data validation library, enforcing type annotations at runtime. `pydantic-settings` provides environment variable management.

#### What does it do in this project?
- **Configuration Management (`app/core/config.py`):** Automatically reads and validates configuration from `.env` files into a strongly typed `Settings` singleton:
  ```python
  class Settings(BaseSettings):
      app_name: str
      groq_api_key: str
      pinecone_api_key: str
      embedding_model: str = "all-minilm-l6-v2"
      top_k: int = 4
      max_retries: int = 1
  ```
- **Request Validation:** Validates incoming payloads (`ChatRequest`) ensuring string lengths satisfy safety boundaries.
- **Agent Output Structuring (`app/rag/state.py`):** Forces LLM decisions into typed schemas (`RouteDecision(route="kb"|"direct")` and `EvidenceGrade(grade="good"|"weak")`).

---

### 9. Document Loaders & Splitters — PDF, Word & Markdown Ingestion

#### What are they?
A combination of `pypdf`, `python-docx`, and `langchain-text-splitters`.

#### What do they do in this project?
- **`PyPDFLoader`:** Reads binary PDF streams, extracts text content, and maps source page numbers.
- **`python-docx`:** Parses Microsoft Word `.docx` documents, iterating through paragraph structures and heading elements.
- **`TextLoader`:** Ingests raw UTF-8 `.md` and `.txt` files.
- **`RecursiveCharacterTextSplitter`:**
  - `chunk_size = 900` characters: Sized to capture complete troubleshooting steps or policy paragraphs.
  - `chunk_overlap = 120` characters: Ensures sentences spanning chunk boundaries maintain coherent semantic context.

---

### 10. SQLite3 — Structured Telemetry & Audit Logging

#### What is it?
SQLite3 is a self-contained, serverless, zero-configuration SQL database engine included in Python's standard library.

#### What does it do in this project?
- **Audit Persistence (`app/services/audit.py`):** Every chat interaction writes a row into `data/audit.db` within the `query_audit` table:
  - `id`: Auto-incrementing identifier.
  - `created_at`: UTC ISO-8601 timestamp.
  - `question`: User query string.
  - `source_used`: Decision outcome (`private_kb`, `web_search`, `direct`, `insufficient`).
  - `trace_json`: Complete array of LangGraph execution steps.
- **Compliance & Analytics:** Allows enterprise administrators to audit copilot decisions, track weak evidence rates, and review user inquiries.

---

### 11. Modern Vanilla Frontend — Glassmorphic Dark UI & Marked.js

#### What is it?
A clean web client constructed using native HTML5, modern CSS3 (Custom Properties, Flexbox, CSS Grid, Glassmorphic blurs), and Vanilla ES6+ JavaScript, with **Marked.js** for Markdown parsing.

#### What does it do in this project?
- **Visual State Visualizer:** Highlights active LangGraph nodes in real time across the sidebar step tracker (`Route ➔ Retrieve ➔ Grade ➔ Fallback ➔ Rewrite ➔ Answer`).
- **Live Trace Feed:** Displays the exact decision sequence in the right-hand inspection drawer.
- **Source Badges:** Color-coded badges indicating whether an answer originated from `PRIVATE_KB`, `WEB_SEARCH`, or `DIRECT`.
- **Evidence Citations Tray:** Renders clickable document names or external URLs with citation chips.
- **Live File Uploader:** Modal dialog supporting drag-and-drop document upload directly into Pinecone.
- **Marked.js Integration:** Renders LLM output into cleanly formatted bold headers, numbered procedures, monospace code tags, and tables.

#### Why was it chosen?
- **Zero Build Step:** No `npm install`, Webpack, Vite, or gigabytes of `node_modules`. Runs instantly out of the box.
- **Peak Performance:** Instant page loads, zero client-side framework overhead.

---

### 12. Docker — Containerization & Reproducible Deployment

#### What is it?
Docker packages software into standardized containers containing system dependencies, libraries, code, and runtime environments.

#### What does it do in this project?
- **Container Definition (`Dockerfile`):**
  - Uses `python:3.11-slim` for minimal image size and fast pull times.
  - Pre-installs Python packages from `requirements.txt`.
  - Exposes port `8000`.
  - Starts the application via `python run.py`.
- **Environment Isolation:** Guarantees identical execution across macOS, Windows (WSL2), and Linux cloud servers (AWS EC2, Render, Railway, DigitalOcean).

---

## 🔄 End-to-End Data Flow: How the Stack Works Together

Here is a step-by-step walkthrough of what happens under the hood when a user asks:  
*"How do I configure company VPN on my laptop?"*

```
Step 1: User types query in Browser UI
  │
  ▼
Step 2: Frontend sends POST /api/chat to FastAPI
  │
  ▼
Step 3: FastAPI initializes LangGraph AgentState and invokes workflow.py
  │
  ▼
Step 4: [Node: route_question]
  │   - Groq classifies question intent via JSON Mode
  │   - Decision: "route" = "kb" (enterprise technical question)
  │
  ▼
Step 5: [Node: retrieve_kb]
  │   - HuggingFace (all-MiniLM-L6-v2) embeds question into 384d vector locally
  │   - Pinecone searches index "enterprise-it-kb" for top 4 cosine-similar chunks
  │   - Returns chunks from company_it_handbook.md
  │
  ▼
Step 6: [Node: grade_kb]
  │   - Groq evaluates if retrieved handbook chunks fully answer VPN setup
  │   - Decision: "grade" = "good"
  │
  ▼
Step 7: [Node: generate_from_kb]
  │   - Groq synthesizes concise, step-by-step instructions strictly from KB text
  │   - Extracts source citation metadata ("company_it_handbook.md")
  │
  ▼
Step 8: SQLite Audit Logger writes query, source ("private_kb"), and trace log to data/audit.db
  │
  ▼
Step 9: FastAPI returns JSON payload to Frontend
  │
  ▼
Step 10: Frontend updates UI:
      - Renders formatted steps via Marked.js
      - Attaches "PRIVATE_KB" citation chip
      - Animates LangGraph steps in the execution trace drawer
```

---

## 💡 Key Architectural Advantages

1. **100% Free-Tier Operation:**  
   Combines Groq (free fast LLMs), HuggingFace (free local embeddings), Pinecone (free serverless vector DB), and Tavily (free web search tier) to deliver zero-cost deployment.

2. **Zero Hallucination Guarantee:**  
   The LLM is strictly constrained to synthesize answers only from verified retrieved context. If evidence is graded weak and web search fails, it explicitly refuses to invent policies.

3. **Autonomous Self-Correction:**  
   If internal company documentation lacks answers, the agent doesn't fail; it autonomously searches external vendor documentation and transparently flags the answer as external.

4. **Complete Traceability & Enterprise Compliance:**  
   Every routing choice, retrieval confidence score, and query rewrite is recorded in SQLite and displayed directly in the user interface.

5. **Extensibility & Modularity:**  
   Every architectural layer (LLM, Vector DB, Embeddings, Search) is isolated behind clean abstraction layers, enabling drop-in upgrades without refactoring core logic.
