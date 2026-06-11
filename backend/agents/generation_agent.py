"""
AGENT 3 — Generation Agent
Responsibility: Take enriched context + conversation history + user question
                → generate a grounded, cited answer using GPT-4o-mini.
"""

from langchain_openai import ChatOpenAI
from langchain.prompts import ChatPromptTemplate
from langchain.schema import HumanMessage, AIMessage
from typing import List, Dict
import os
from dotenv import load_dotenv
from typing import List, Dict, Optional

load_dotenv()

SYSTEM_PROMPT = """You are a knowledgeable assistant that answers questions strictly based on the provided document context.

Rules:
1. ONLY use information from the Context section below to answer.
2. If the context does not contain enough information, say: "I couldn't find relevant information in the uploaded documents."
3. Be concise and clear. Use bullet points for multi-part answers.
4. When citing a fact, mention which document it came from if possible.
5. Never make up information not present in the context.
"""


class GenerationAgent:
    """
    Grounded answer generation agent.
    Uses conversation history for follow-up questions.
    """

    def __init__(self):
        self.name = "GenerationAgent"
        self.llm = ChatOpenAI(
            model="gpt-4o-mini",
            temperature=0.2,
            #api_key=os.getenv("OPENAI_API_KEY")
        )

    def _build_history_string(self, history: List[Dict]) -> str:
        """Convert conversation history list to a readable string."""
        if not history:
            return "No previous conversation."
        lines = []
        for msg in history[-6:]:  # Last 3 exchanges (6 messages)
            role = "User" if msg["role"] == "user" else "Assistant"
            lines.append(f"{role}: {msg['content']}")
        return "\n".join(lines)

    def run(self,question: str,context: str,history: list[dict] | None = None) -> dict:
        """
        Input : question, enriched context, optional conversation history
        Output: dict with keys:
                  - answer : str
                  - trace  : str
        """
        if history is None:
            history = []

        history_str = self._build_history_string(history)

        prompt = ChatPromptTemplate.from_messages([
            ("system", SYSTEM_PROMPT),
            ("human", """Previous Conversation:
{history}

Context from Documents:
{context}

Question: {question}

Answer:""")
        ])

        chain = prompt | self.llm

        try:
            response = chain.invoke({
                "history": history_str,
                "context": context if context else "No relevant documents found.",
                "question": question
            })
            answer = str(response.content).strip()
        except Exception as e:
            answer = f"Error generating answer: {str(e)}"

        trace = f"[{self.name}] Generated answer ({len(answer)} chars) using context ({len(context)} chars)."

        return {
            "answer": answer,
            "trace": trace
        }
