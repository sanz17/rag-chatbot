from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


# ── Upload ──────────────────────────────────────────────
class UploadResponse(BaseModel):
    status: str
    filename: str
    chunks_indexed: int
    message: str


# ── Chat ────────────────────────────────────────────────
class ChatRequest(BaseModel):
    session_id: str
    question: str


class SourceDoc(BaseModel):
    filename: str
    page: Optional[int] = None
    snippet: Optional[str] = None


class ChatResponse(BaseModel):
    answer: str
    sources: List[SourceDoc]
    chunks_used: int
    confidence: float
    session_id: str
    agent_trace: Optional[List[str]] = []


# ── Session ─────────────────────────────────────────────
class SessionCreate(BaseModel):
    title: Optional[str] = "New Chat"


class SessionResponse(BaseModel):
    id: str
    title: str
    created_at: datetime

    class Config:
        from_attributes = True


# ── Message ─────────────────────────────────────────────
class MessageResponse(BaseModel):
    id: int
    session_id: str
    role: str
    content: str
    sources: str        # raw JSON string — parsed on frontend
    chunks_used: int
    confidence: float
    created_at: datetime

    class Config:
        from_attributes = True


# ── Documents ───────────────────────────────────────────
class DocumentInfo(BaseModel):
    id: int
    filename: str
    total_chunks: int
    uploaded_at: datetime

    class Config:
        from_attributes = True
