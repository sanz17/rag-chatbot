from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from sqlalchemy.orm import Session

from db.database import get_db, UploadedDocument
from models.schemas import UploadResponse, DocumentInfo
from utils.pdf_utils import extract_text_from_pdf, chunk_documents
from utils.vector_store import vector_store

router = APIRouter(prefix="/documents", tags=["Documents"])

ALLOWED_EXTENSIONS = {".pdf"}
MAX_FILE_SIZE_MB = 20


@router.post("/upload", response_model=UploadResponse)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    # Ensure filename exists
    filename = file.filename

    if not filename:
        raise HTTPException(
            status_code=400,
            detail="Filename is missing."
        )

    # Validate file type
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported."
        )

    content = await file.read()

    # Validate file size
    size_mb = len(content) / (1024 * 1024)

    if size_mb > MAX_FILE_SIZE_MB:
        raise HTTPException(
            status_code=413,
            detail=(
                f"File too large ({size_mb:.1f} MB). "
                f"Max allowed: {MAX_FILE_SIZE_MB} MB."
            )
        )

    # Extract text from PDF
    raw_docs = extract_text_from_pdf(content, filename)

    if not raw_docs:
        raise HTTPException(
            status_code=422,
            detail=(
                "Could not extract text from PDF. "
                "It may be scanned/image-only."
            )
        )

    # Chunk documents
    chunks = chunk_documents(raw_docs)

    # Index into ChromaDB
    indexed_count = vector_store.add_documents(chunks)

    # Save metadata in SQLite
    doc_record = UploadedDocument(
        filename=filename,
        total_chunks=indexed_count
    )

    db.add(doc_record)
    db.commit()
    db.refresh(doc_record)

    return UploadResponse(
        status="success",
        filename=filename,
        chunks_indexed=indexed_count,
        message=(
            f"'{filename}' indexed successfully "
            f"with {indexed_count} chunks."
        )
    )


@router.get("/list", response_model=list[DocumentInfo])
def list_documents(db: Session = Depends(get_db)):
    docs = (
        db.query(UploadedDocument)
        .order_by(UploadedDocument.uploaded_at.desc())
        .all()
    )

    return docs


@router.get("/stats")
def get_stats(db: Session = Depends(get_db)):
    doc_count = db.query(UploadedDocument).count()
    total_chunks = vector_store.get_collection_count()

    return {
        "documents_uploaded": doc_count,
        "total_chunks_indexed": total_chunks
    }


@router.delete("/clear")
def clear_all(db: Session = Depends(get_db)):
    """
    Clear all indexed documents from both
    ChromaDB and SQLite.
    """

    vector_store.delete_collection()

    db.query(UploadedDocument).delete()
    db.commit()

    return {
        "message": "All documents cleared."
    }