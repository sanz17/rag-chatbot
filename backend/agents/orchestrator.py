"""
ORCHESTRATOR — Multi-Agent RAG Pipeline

Coordinates the 3 agents in sequence:

  1. RetrievalAgent    → fetch relevant chunks from ChromaDB
  2. ContextAgent      → deduplicate, rerank, assemble context
  3. GenerationAgent   → produce grounded answer
"""

from typing import List, Dict, Optional

from agents.retrieval_agent import RetrievalAgent
from agents.context_agent import ContextEnrichmentAgent
from agents.generation_agent import GenerationAgent


class RAGOrchestrator:
    def __init__(self):
        self.retrieval_agent = RetrievalAgent(top_k=4)
        self.context_agent = ContextEnrichmentAgent()
        self.generation_agent = GenerationAgent()

    def run(
        self,
        question: str,
        history: Optional[List[Dict]] = None
    ) -> Dict:
        """
        Full RAG pipeline for a single question.

        Args:
            question: User query
            history: Previous conversation history

        Returns:
            {
                "answer": str,
                "sources": list,
                "chunks_used": int,
                "confidence": float,
                "agent_trace": list
            }
        """

        # Initialize history if not provided
        if history is None:
            history = []

        trace_log = []

        # ── Agent 1: Retrieve ──────────────────────────────────────────
        retrieval_result = self.retrieval_agent.run(question)

        trace_log.append(retrieval_result["trace"])

        chunks = retrieval_result["chunks"]
        confidence = retrieval_result["confidence"]

        # ── Agent 2: Enrich Context ────────────────────────────────────
        context_result = self.context_agent.run(question, chunks)

        trace_log.append(context_result["trace"])

        context = context_result["context"]
        sources = context_result["sources"]

        # ── Agent 3: Generate Answer ───────────────────────────────────
        generation_result = self.generation_agent.run(
            question=question,
            context=context,
            history=history
        )

        trace_log.append(generation_result["trace"])

        answer = generation_result["answer"]

        return {
            "answer": answer,
            "sources": sources,
            "chunks_used": len(chunks),
            "confidence": confidence,
            "agent_trace": trace_log,
        }


# Singleton instance
orchestrator = RAGOrchestrator()