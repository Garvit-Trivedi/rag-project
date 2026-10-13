#  RAG Copilot

---

## 💡 How It Works

In simple terms: you ask a question → the agent **thinks before answering**.

Instead of just blasting your question directly at a language model (standard chatbot behavior), this copilot runs it through a **multi-step reasoning pipeline**:

1. **Is this an IT question?**  
   The agent first classifies your query. Greetings or off-topic questions get answered immediately without touching the knowledge base.

2. **Search the private company knowledge base first.**  
   Your question is converted into a 384-dimensional embedding vector (locally, using HuggingFace — no API cost) and compared against indexed company documents stored in Pinecone. The top matching chunks are retrieved.

3. **Grade the evidence — is it actually useful?**  
   The LLM reads the retrieved chunks and scores them. If they're relevant and confident → proceed to answer. If they're weak or off-topic → don't just hallucinate; go find better information.

4. **If evidence is weak → search the live web.**  
   Tavily's search API pulls real-time results from vendor status pages, Microsoft/Cisco documentation, and public IT forums. This is how it answers questions about live outages.

5. **Rewrite the query if needed.**  
   If the first search round returned poor results, the agent rephrases the question into a better search query and tries again.

6. **Generate a grounded, cited answer.**  
   The final answer is synthesized strictly from the retrieved evidence. Every claim is tied to a source (`PRIVATE_KB` or `WEB_SEARCH`) and displayed alongside citations.

> **In one line:** It's a self-correcting research assistant — it finds information, checks if that information is good enough, and only then writes an answer.

---

## ⚠️ Known Breaking Points & Limitations

These are the real-world edge cases and constraints you should be aware of before deploying or demoing this project.

### 1. 🔑 Groq Free Tier Rate Limits
- **Limit:** ~6,000 tokens/minute, ~600 requests/day on the free tier.
- **Breaking point:** Under heavy use or long responses, requests will hit `429 Rate Limit Exceeded` errors.
- **Fix:** Add `OPENAI_API_KEY` to `.env` and set `LLM_PROVIDER=openai` to switch providers, or upgrade to Groq paid tier.

### 2. 📌 Pinecone Free Tier Index Limit
- **Limit:** 1 active index, 2GB storage on the Serverless free tier.
- **Breaking point:** If you create multiple indexes or ingest very large document sets (hundreds of PDFs), you'll hit storage or index count limits.
- **Fix:** Delete old vectors via the Pinecone console, or upgrade to a paid plan.

### 3. 🔍 Tavily Free Tier Search Limit
- **Limit:** 1,000 free API credits/month.
- **Breaking point:** The web search fallback will silently fail (or return empty results) once monthly credits are exhausted, causing the agent to generate answers with no web evidence.
- **Fix:** Monitor usage at [tavily.com](https://tavily.com). The app will degrade gracefully to KB-only responses.

### 4. 🐍 Python Version Compatibility
- **Requirement:** Python **3.10, 3.11, or 3.12** strictly.
- **Breaking point:** Python 3.13+ breaks `langchain-pinecone`, `fastembed`, and several LangChain packages. Python 3.9 may work but is untested.
- **Fix:** Use `python3.12 -m venv venv` to create your virtual environment explicitly. Do **not** use the system Python if it is 3.13+.

### 5. ❄️ Cold Start on First Query
- **Behavior:** The first question after starting the server takes **5–15 seconds** longer than usual.
- **Cause:** HuggingFace downloads the `all-MiniLM-L6-v2` embedding model (~90MB) and caches it on first use. Pinecone also initializes its connection pool.
- **Not a bug.** Every subsequent query is fast (~1–3s).

### 6. 📄 Empty Knowledge Base = Poor Answers
- **Breaking point:** If you forget to run `python ingest_sample_kb.py` before starting the app, Pinecone has no documents. The agent will always grade evidence as `WEAK`, always trigger Tavily web search, and never return private KB answers.
- **Fix:** Always run the ingestion script at least once, or upload a document via the UI **before** testing.

### 7. 📁 Large File Ingestion Timeout
- **Limit:** Files above ~5MB may time out during ingestion via the UI upload.
- **Cause:** The app chunks and embeds documents synchronously in the request lifecycle.
- **Fix:** For large files, use the script `python ingest_sample_kb.py` (modify it to point to your file), or split the document before uploading.

### 8. 🌐 Vercel / Serverless Deployment Limitations
- **Breaking point:** The app is **not suitable for Vercel** in production. The 500MB bundle size limit, 10-second function timeout, and read-only filesystem all conflict with HuggingFace model downloads, SQLite writes, and file uploads.
- **Fix:** Deploy to **Render.com** or **Hugging Face Spaces** (both support Docker and persistent compute).

### 9. 🖥️ No Conversation Memory
- **Breaking point:** The UI does not support multi-turn conversation memory. Each question is an independent, stateless pipeline execution.
- **There is no context carry-over.** If you ask "What is VPN?" then follow up with "How do I reset it?", the second question has no memory of the first.
- **Fix:** This is a roadmap item — adding LangGraph memory/checkpointing support.

---

## 🚀 Running Locally

### Prerequisites
You need **3 free API keys** before starting:
- **Groq** → [console.groq.com](https://console.groq.com) (free LLM inference)
- **Pinecone** → [pinecone.io](https://www.pinecone.io) (free vector database)
- **Tavily** → [tavily.com](https://tavily.com) (free web search)

---

### Step 1 — Clone the Repository
```bash
git clone https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
cd rag-project
```

### Step 2 — Create a Virtual Environment (Python 3.12 required)
```bash
python3.12 -m venv venv
source venv/bin/activate        # Linux / macOS
# venv\Scripts\activate         # Windows
```

> ⚠️ Do **not** use the Anaconda base environment or Python 3.13+. Both will break dependency installation.

### Step 3 — Install Dependencies
```bash
pip install --upgrade pip
pip install -r requirements.txt
```

### Step 4 — Configure Environment Variables
```bash
cp .env.example .env
```
Open `.env` and fill in your API keys:
```env
GROQ_API_KEY=gsk_your_key_here
PINECONE_API_KEY=pcsk_your_key_here
PINECONE_INDEX_NAME=enterprise-it-kb
TAVILY_API_KEY=tvly-your_key_here
```

### Step 5 — Ingest the Sample Knowledge Base
This indexes the sample IT handbook into your Pinecone index. **Run this once before starting the app.**
```bash
python ingest_sample_kb.py
```

### Step 6 — Start the Server
```bash
python run.py
```
The app will be live at → **[http://localhost:8000](http://localhost:8000)**

---

### Common Issues & Fixes

| Problem | Fix |
|---|---|
| `ModuleNotFoundError: No module named 'fastapi'` | Run `conda deactivate` first, then `source venv/bin/activate` |
| Python 3.13+ dependency errors | Recreate venv with `python3.12 -m venv venv` |
| First query is very slow (10–15s) | Normal — HuggingFace model downloads on first run only |
| Answers always from web, never from private KB | You skipped Step 5. Run `python ingest_sample_kb.py` |
| Port 8000 already in use | Set `PORT=8001` in `.env` and restart |

