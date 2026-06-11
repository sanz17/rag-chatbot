# 🤖 Multi-Agent RAG Chatbot

Upload PDFs and chat with them using a **3-agent pipeline**: Retrieval → Context Enrichment → Generation.

---

## 🏗️ Folder Structure

```
rag-chatbot/
│
├── backend/                        ← FastAPI Python backend
│   ├── main.py                     ← App entry point, registers all routes
│   ├── requirements.txt            ← All Python dependencies
│   ├── .env.example                ← Copy this to .env and fill in your API key
│   │
│   ├── agents/                     ← The 3 AI agents
│   │   ├── retrieval_agent.py      ← Agent 1: Semantic search in ChromaDB
│   │   ├── context_agent.py        ← Agent 2: Dedup, rerank, assemble context
│   │   ├── generation_agent.py     ← Agent 3: GPT-4o-mini answer generation
│   │   └── orchestrator.py        ← Ties all 3 agents together
│   │
│   ├── routes/                     ← FastAPI route handlers
│   │   ├── chat_routes.py          ← POST /chat/message, GET /chat/history
│   │   ├── document_routes.py      ← POST /documents/upload, GET /documents/list
│   │   └── session_routes.py      ← POST /sessions/create, GET /sessions/list
│   │
│   ├── db/
│   │   └── database.py             ← SQLite models (Sessions, Messages, Documents)
│   │
│   ├── models/
│   │   └── schemas.py              ← Pydantic request/response schemas
│   │
│   └── utils/
│       ├── pdf_utils.py            ← PDF text extraction + chunking
│       └── vector_store.py        ← ChromaDB singleton wrapper
│
└── frontend/                       ← React frontend
    ├── package.json
    ├── public/
    │   └── index.html
    └── src/
        ├── App.jsx                 ← Root layout (Sidebar + ChatWindow)
        ├── index.js                ← React entry point
        ├── utils/
        │   └── api.js              ← All axios API calls
        └── components/
            ├── Sidebar.jsx         ← Sessions list + PDF upload panel
            ├── ChatWindow.jsx      ← Main chat UI
            ├── ChatMessage.jsx     ← Individual message bubble
            └── AgentTrace.jsx     ← Expandable agent debug trace
```

---

## ⚙️ Architecture — How the 3 Agents Work

```
User Question
     │
     ▼
┌─────────────────────┐
│  Agent 1: Retrieval  │  ← Queries ChromaDB with semantic similarity search
│                     │     Returns top-4 relevant chunks + confidence scores
└─────────┬───────────┘
          │ chunks + scores
          ▼
┌──────────────────────────┐
│  Agent 2: Context Agent  │  ← Deduplicates near-identical chunks
│                          │     Reranks chunks via LLM relevance scoring
│                          │     Assembles clean context string
└──────────┬───────────────┘
           │ enriched context
           ▼
┌──────────────────────────┐
│  Agent 3: Generation     │  ← Uses GPT-4o-mini with system prompt
│                          │     Grounds answer strictly in context
│                          │     Includes conversation history for follow-ups
└──────────┬───────────────┘
           │
           ▼
    Final Answer + Sources + Confidence
```

---

## 🚀 Setup — Step by Step

### Prerequisites
- Python 3.10+
- Node.js 18+
- An OpenAI API key → https://platform.openai.com/api-keys

---

### Step 1 — Clone / Create the project

```bash
# If you got this as a zip, just extract it.
# Otherwise create the folder:
mkdir rag-chatbot && cd rag-chatbot
```

---

### Step 2 — Backend Setup

```bash
# Navigate to backend
cd backend

# Create a Python virtual environment
python -m venv venv

# Activate it
# On Mac/Linux:
source venv/bin/activate
# On Windows:
venv\Scripts\activate

# Install all dependencies
pip install -r requirements.txt
```

---

### Step 3 — Configure Environment Variables

```bash
# Copy the example file
cp .env.example .env

# Open .env and set your OpenAI key:
# OPENAI_API_KEY=sk-your-actual-key-here
```

Your `.env` should look like:
```
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
CHROMA_PERSIST_DIR=./chroma_storage
DATABASE_URL=sqlite:///./rag_chat.db
COLLECTION_NAME=documents
TOP_K_RESULTS=4
CHUNK_SIZE=500
CHUNK_OVERLAP=50
```

---

### Step 4 — Run the Backend

```bash
# Make sure you're in the backend/ folder with venv activated
uvicorn main:app --reload --port 8000
```

You should see:
```
✅ Database tables created
✅ VectorStore initialized at ./chroma_storage
🚀 RAG Chatbot API is running
INFO:     Uvicorn running on http://127.0.0.1:8000
```

Visit **http://localhost:8000/docs** to see the interactive Swagger UI for all API endpoints.

---

### Step 5 — Frontend Setup

Open a **new terminal**:

```bash
# Navigate to frontend
cd frontend

# Install Node dependencies
npm install

# Start React dev server
npm start
```

The app opens at **http://localhost:3000**

---

## 📖 How to Use

1. Open http://localhost:3000
2. Click **"📤 Upload PDF"** in the left panel (Documents tab)
3. Upload one or more PDF files
4. Click **"+ New Chat"** to start a session
5. Type a question and press Enter
6. See the answer with sources and agent trace

---

## 🔌 API Endpoints Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/documents/upload` | Upload a PDF |
| GET | `/documents/list` | List all uploaded documents |
| GET | `/documents/stats` | Get chunk count stats |
| POST | `/sessions/create` | Create a new chat session |
| GET | `/sessions/list` | List all sessions |
| DELETE | `/sessions/{id}` | Delete a session |
| POST | `/chat/message` | Send a message, get AI response |
| GET | `/chat/history/{session_id}` | Get full chat history |

---

## 🐛 Troubleshooting

**`ModuleNotFoundError`**
→ Make sure your virtual environment is activated (`source venv/bin/activate`)

**`CORS error` in browser**
→ Make sure the backend is running on port 8000

**`openai.AuthenticationError`**
→ Check your `.env` file has the correct `OPENAI_API_KEY`

**`Could not extract text from PDF`**
→ The PDF may be scanned/image-based. Use a text-based PDF.

**`ChromaDB error on first run`**
→ Delete the `chroma_storage/` folder and restart the backend.

---

## 💡 Interview Talking Points

1. **Why 3 agents?** — Separation of concerns: retrieval, reranking, and generation are independent concerns with different failure modes
2. **Why ChromaDB?** — Persistent local vector store, no external service needed for a demo
3. **Chunk strategy** — 500 chars with 50 overlap balances context window usage vs retrieval granularity
4. **Confidence score** — Computed from L2 distance → relevance conversion; surfaces low-quality retrievals
5. **Context enrichment agent** — LLM-based reranking is more semantic than pure cosine similarity
6. **Conversation history** — Last 6 messages passed to generation agent enables follow-up questions
7. **Scale improvements** — Could replace ChromaDB with Pinecone, add caching with Redis, use async agents in parallel

---

## 📚 Key Libraries Used

| Library | Role |
|---------|------|
| `langchain` | Document loading, text splitting, prompt templates |
| `langchain-openai` | OpenAI LLM integration |
| `chromadb` | Vector store for semantic search |
| `fastapi` | REST API framework |
| `sqlalchemy` | ORM for SQLite (sessions, messages, docs) |
| `pypdf` | PDF text extraction |
| `react` | Frontend UI |
| `axios` | HTTP client for API calls |
| `react-markdown` | Renders markdown in chat bubbles |
