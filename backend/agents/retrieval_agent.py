"""
AGENT 1 — Retrieval Agent
Responsibility: Take the user question → fetch relevant document chunks from ChromaDB
                → return ranked chunks + compute a relevance confidence score.
"""

from langchain.schema import Document
from utils.vector_store import vector_store
from typing import List, Dict, Tuple
import math


class RetrievalAgent:
    """
    Semantic retrieval agent using ChromaDB vector similarity search.
    Also scores confidence based on the distribution of similarity scores.
    """

    def __init__(self, top_k: int = 4):
        self.top_k = top_k
        self.name = "RetrievalAgent"

    def run(self, query: str) -> Dict:
        """
        Input : user query string
        Output: dict with keys:
                  - chunks       : List[Document]
                  - scores       : List[float]   (0–1, higher = more relevant)
                  - confidence   : float          (overall retrieval confidence 0–1)
                  - trace        : str            (log message for agent trace)
        """
        # Fetch chunks with raw similarity scores
        results: List[Tuple[Document, float]] = \
            vector_store.similarity_search_with_score(query, k=self.top_k)

        if not results:
            return {
                "chunks": [],
                "scores": [],
                "confidence": 0.0,
                "trace": f"[{self.name}] No relevant chunks found for query."
            }

        chunks, raw_scores = zip(*results)
        chunks = list(chunks)
        raw_scores = list(raw_scores)

        # ChromaDB returns L2 distance (lower = better).
        # Convert to a 0–1 relevance score: relevance = 1 / (1 + distance)
        relevance_scores = [round(1.0 / (1.0 + s), 4) for s in raw_scores]

        # Overall confidence = mean of top relevance scores
        confidence = round(sum(relevance_scores) / len(relevance_scores), 4)

        trace = (
            f"[{self.name}] Retrieved {len(chunks)} chunks. "
            f"Relevance scores: {relevance_scores}. "
            f"Confidence: {confidence:.2%}"
        )

        return {
            "chunks": chunks,
            "scores": relevance_scores,
            "confidence": confidence,
            "trace": trace
        }
