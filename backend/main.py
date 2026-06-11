from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from db.database import init_db
from routes.chat_routes import router as chat_router
from routes.document_routes import router as document_router
from routes.session_routes import router as session_router

# ── App Initialization ─────────────────────────────────────────────────────────
app = FastAPI(
    title="Multi-Agent RAG Chatbot API",
    description="Upload documents and chat with them using a 3-agent RAG pipeline.",
    version="1.0.0"
)

# ── CORS (allow React dev server) ──────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# ── Register Routers ───────────────────────────────────────────────────────────
app.include_router(chat_router)
app.include_router(document_router)
app.include_router(session_router)


# ── Startup Event ──────────────────────────────────────────────────────────────
@app.on_event("startup")
def on_startup():
    init_db()
    print("🚀 RAG Chatbot API is running")


# ── Health Check ───────────────────────────────────────────────────────────────
@app.get("/", tags=["Health"])
def root():
    return {
        "status": "ok",
        "message": "Multi-Agent RAG Chatbot API",
        "docs": "/docs"
    }

@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy"}
