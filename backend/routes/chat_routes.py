from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from db.database import get_db, ChatMessage, ChatSession
from models.schemas import ChatRequest, ChatResponse, MessageResponse
from agents.orchestrator import orchestrator
import uuid, json

router = APIRouter(prefix="/chat", tags=["Chat"])


def get_session_history(session_id: str, db: Session) -> list:
    """Fetch last 10 messages of a session as a list of dicts."""
    msgs = (
        db.query(ChatMessage)
        .filter(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at.desc())
        .limit(10)
        .all()
    )
    msgs.reverse()
    return [{"role": m.role, "content": m.content} for m in msgs]


@router.post("/message", response_model=ChatResponse)
def send_message(payload: ChatRequest, db: Session = Depends(get_db)):
    # Validate session exists
    session = db.query(ChatSession).filter(ChatSession.id == payload.session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    # Fetch conversation history for context
    history = get_session_history(payload.session_id, db)

    # Run multi-agent pipeline
    result = orchestrator.run(question=payload.question, history=history)

    # Save user message
    user_msg = ChatMessage(
        session_id=payload.session_id,
        role="user",
        content=payload.question,
        sources="[]",
        chunks_used=0,
        confidence=0.0
    )
    db.add(user_msg)

    # Save assistant message
    assistant_msg = ChatMessage(
        session_id=payload.session_id,
        role="assistant",
        content=result["answer"],
        sources=json.dumps(result["sources"]),
        chunks_used=result["chunks_used"],
        confidence=result["confidence"]
    )
    db.add(assistant_msg)

    # Auto-update session title from first user question
    if len(history) == 0:
        session.title = str(payload.question[:60])  # type: ignore

    db.commit()

    return ChatResponse(
        answer=result["answer"],
        sources=result["sources"],
        chunks_used=result["chunks_used"],
        confidence=result["confidence"],
        session_id=payload.session_id,
        agent_trace=result["agent_trace"]
    )


@router.get("/history/{session_id}", response_model=list[MessageResponse])
def get_history(session_id: str, db: Session = Depends(get_db)):
    msgs = (
        db.query(ChatMessage)
        .filter(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at.asc())
        .all()
    )
    return msgs
