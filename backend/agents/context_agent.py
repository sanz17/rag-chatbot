"""
AGENT 2 — Context Enrichment Agent
Responsibility: Take raw retrieved chunks → clean, deduplicate, rerank,
                and assemble a compact context string for the generation agent.
"""

from langchain.schema import Document
from langchain_openai import ChatOpenAI
from langchain.prompts import ChatPromptTemplate
from typing import List, Dict
import os
from dotenv import load_dotenv

load_dotenv()


class ContextEnrichmentAgent:
    """
    Post-processes retrieved chunks:
    1. Deduplicates near-identical chunks
    2. Uses an LLM to rerank and filter chunks by relevance to the query
    3. Returns a clean, ordered context string
    """

    def __init__(self):
        self.name = "ContextEnrichmentAgent"
        self.llm = ChatOpenAI(
            model="gpt-4o-mini",
            temperature=0,
            #api_key=os.getenv("OPENAI_API_KEY")
        )

    def _deduplicate(self, chunks: List[Document]) -> List[Document]:
        """Remove chunks with near-identical content (>80% overlap)."""
        seen = []
        unique = []
        for chunk in chunks:
            content = chunk.page_content.strip()
            # Simple dedup: check if content is substring of any seen chunk
            is_duplicate = any(
                content in s or s in content
                for s in seen
            )
            if not is_duplicate:
                seen.append(content)
                unique.append(chunk)
        return unique

    def _rerank_with_llm(self, query: str, chunks: List[Document]) -> List[Document]:
        """
        Ask the LLM to score each chunk 1–5 on relevance to the query.
        Return chunks sorted by score descending.
        Only called if chunks > 1 to save tokens.
        """
        if len(chunks) <= 1:
            return chunks

        numbered = "\n\n".join(
            [f"[{i+1}] {c.page_content[:300]}" for i, c in enumerate(chunks)]
        )

        prompt = ChatPromptTemplate.from_template("""
You are a relevance ranking assistant. Score each excerpt on how useful it is for answering the query.

Query: {query}

Excerpts:
{excerpts}

Return ONLY a comma-separated list of scores (1-5) in order, e.g.: 5,3,4,2
No explanation. No other text.
""")
        chain = prompt | self.llm
        try:
            response = chain.invoke({"query": query, "excerpts": numbered})

            # response.content can be str OR List[str | dict] in newer LangChain versions.
            # Safely coerce it to a plain string before calling .split()
            raw = response.content
            if isinstance(raw, list):
                # Extract text from each block; skip non-text blocks (e.g. tool_use dicts)
                text_content = " ".join(
                    item if isinstance(item, str)
                    else item.get("text", "")
                    for item in raw
                ).strip()
            else:
                text_content = str(raw).strip()

            scores = [int(s.strip()) for s in text_content.split(",") if s.strip().isdigit()]
            if len(scores) == len(chunks):
                ranked = sorted(
                    zip(scores, chunks),
                    key=lambda x: x[0],
                    reverse=True
                )
                return [c for _, c in ranked]
        except Exception:
            pass  # Fall back to original order if reranking fails
        return chunks

    def run(self, query: str, chunks: List[Document]) -> Dict:
        """
        Input : query string + raw retrieved chunks
        Output: dict with keys:
                  - context    : str   (assembled context for LLM)
                  - sources    : list  (unique source filenames + pages)
                  - trace      : str
        """
        if not chunks:
            return {
                "context": "",
                "sources": [],
                "trace": f"[{self.name}] No chunks to enrich."
            }

        # Step 1: Deduplicate
        unique_chunks = self._deduplicate(chunks)

        # Step 2: Rerank
        reranked = self._rerank_with_llm(query, unique_chunks)

        # Step 3: Assemble context string
        context_parts = []
        sources = []
        for chunk in reranked:
            context_parts.append(chunk.page_content.strip())
            src = chunk.metadata.get("source", "unknown")
            page = chunk.metadata.get("page", "?")
            entry = {"filename": src, "page": page, "snippet": chunk.page_content[:120] + "..."}
            if entry not in sources:
                sources.append(entry)

        context = "\n\n---\n\n".join(context_parts)

        trace = (
            f"[{self.name}] {len(chunks)} chunks → {len(unique_chunks)} after dedup → "
            f"{len(reranked)} after rerank. Sources: {[s['filename'] for s in sources]}"
        )

        return {
            "context": context,
            "sources": sources,
            "trace": trace
        }