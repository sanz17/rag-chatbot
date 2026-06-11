from langchain_community.vectorstores import Chroma
from langchain_openai import OpenAIEmbeddings
from langchain.schema import Document
from typing import List, Tuple
import os
from dotenv import load_dotenv

load_dotenv()

CHROMA_PERSIST_DIR = os.getenv("CHROMA_PERSIST_DIR", "./chroma_storage")
COLLECTION_NAME = os.getenv("COLLECTION_NAME", "documents")
TOP_K = int(os.getenv("TOP_K_RESULTS", 4))


class VectorStoreManager:
    """
    Singleton wrapper around ChromaDB.
    Handles document ingestion and semantic retrieval.
    """

    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized:
            return
        self.embeddings = OpenAIEmbeddings()
        self.vectorstore = Chroma(
            collection_name=COLLECTION_NAME,
            embedding_function=self.embeddings,
            persist_directory=CHROMA_PERSIST_DIR
        )
        self._initialized = True
        print(f"✅ VectorStore initialized at {CHROMA_PERSIST_DIR}")

    def add_documents(self, chunks: List[Document]) -> int:
        """Index a list of document chunks. Returns count added."""
        self.vectorstore.add_documents(chunks)
        self.vectorstore.persist()
        return len(chunks)

    def similarity_search(self, query: str, k: int = TOP_K) -> List[Document]:
        """Return top-k most relevant document chunks for the query."""
        return self.vectorstore.similarity_search(query, k=k)

    def similarity_search_with_score(self, query: str, k: int = TOP_K) -> List[Tuple[Document, float]]:
        """Return top-k chunks WITH similarity scores (lower = more similar in L2 space)."""
        return self.vectorstore.similarity_search_with_score(query, k=k)

    def get_collection_count(self) -> int:
        """Return total number of indexed chunks."""
        return self.vectorstore._collection.count()

    def delete_collection(self):
        """Clear all documents from the vector store."""
        self.vectorstore.delete_collection()
        print("🗑️ Vector store cleared")


# Singleton instance
vector_store = VectorStoreManager()
