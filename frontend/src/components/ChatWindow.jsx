import { useState, useEffect, useRef } from "react";
import ChatMessage from "./ChatMessage";
import AgentTrace from "./AgentTrace";
import { sendMessage, getChatHistory } from "../utils/api";

export default function ChatWindow({ sessionId }) {
  const [messages, setMessages] = useState([]);       // {role, content, sources, confidence, chunks_used, trace?}
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  // Load history when session changes
  useEffect(() => {
    if (!sessionId) { setMessages([]); return; }
    getChatHistory(sessionId)
      .then(hist => setMessages(hist.map(m => ({
        ...m,
        sources: m.sources || "[]"
      }))))
      .catch(() => setMessages([]));
  }, [sessionId]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async () => {
    const q = input.trim();
    if (!q || !sessionId || loading) return;

    setInput("");
    setError("");

    // Optimistically add user message
    setMessages(prev => [...prev, { role: "user", content: q, sources: "[]" }]);
    setLoading(true);

    try {
      const data = await sendMessage(sessionId, q);
      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: data.answer,
          sources: JSON.stringify(data.sources),
          confidence: data.confidence,
          chunks_used: data.chunks_used,
          trace: data.agent_trace
        }
      ]);
    } catch (err) {
      setError(err.response?.data?.detail || "Something went wrong. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  if (!sessionId) {
    return (
      <div style={styles.emptyState}>
        <div style={styles.emptyIcon}>🤖</div>
        <h2 style={styles.emptyTitle}>Multi-Agent RAG Chatbot</h2>
        <p style={styles.emptySubtitle}>
          Upload PDFs using the left panel, then start a new chat to ask questions about them.
        </p>
        <div style={styles.agentDiagram}>
          {[
            { icon: "🔍", name: "Retrieval Agent", desc: "Semantic search in ChromaDB" },
            { icon: "🧠", name: "Context Agent", desc: "Deduplicate & rerank chunks" },
            { icon: "✍️", name: "Generation Agent", desc: "Grounded answer via GPT-4o" }
          ].map((a, i) => (
            <div key={i} style={styles.agentCard}>
              <div style={styles.agentCardIcon}>{a.icon}</div>
              <div style={styles.agentCardName}>{a.name}</div>
              <div style={styles.agentCardDesc}>{a.desc}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Messages */}
      <div style={styles.messages}>
        {messages.length === 0 && (
          <div style={styles.startHint}>
            <p>📄 Chat started. Ask anything about your uploaded documents.</p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i}>
            <ChatMessage message={msg} />
            {msg.role === "assistant" && msg.trace && (
              <AgentTrace trace={msg.trace} />
            )}
          </div>
        ))}

        {loading && (
          <div style={styles.typingRow}>
            <div style={styles.avatar}>🤖</div>
            <div style={styles.typing}>
              <span style={styles.dot} />
              <span style={{ ...styles.dot, animationDelay: "0.2s" }} />
              <span style={{ ...styles.dot, animationDelay: "0.4s" }} />
            </div>
          </div>
        )}

        {error && (
          <div style={styles.errorBanner}>⚠️ {error}</div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={styles.inputArea}>
        <textarea
          style={styles.textarea}
          value={input}
          placeholder="Ask a question about your documents..."
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          rows={2}
          disabled={loading}
        />
        <button
          style={{ ...styles.sendBtn, opacity: loading || !input.trim() ? 0.5 : 1 }}
          onClick={handleSend}
          disabled={loading || !input.trim()}
        >
          {loading ? "⏳" : "➤"}
        </button>
      </div>
      <p style={styles.hint}>Press Enter to send · Shift+Enter for new line</p>
    </div>
  );
}

const styles = {
  container: { display: "flex", flexDirection: "column", height: "100vh", background: "#f8fafc" },
  messages: { flex: 1, overflowY: "auto", padding: "24px 32px 12px" },
  inputArea: { display: "flex", gap: 10, padding: "12px 32px 6px", background: "#fff", borderTop: "1px solid #e5e7eb", alignItems: "flex-end" },
  textarea: { flex: 1, resize: "none", border: "1px solid #d1d5db", borderRadius: 12, padding: "11px 14px", fontSize: 14, fontFamily: "inherit", outline: "none", background: "#f9fafb", lineHeight: 1.5 },
  sendBtn: { background: "#1d4ed8", color: "#fff", border: "none", borderRadius: 10, padding: "11px 18px", fontSize: 18, cursor: "pointer" },
  hint: { textAlign: "center", fontSize: 11, color: "#9ca3af", margin: "4px 0 10px" },
  typingRow: { display: "flex", alignItems: "center", gap: 10, marginBottom: 16 },
  avatar: { width: 32, height: 32, background: "#1e40af", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 },
  typing: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 14, padding: "14px 18px", display: "flex", gap: 5, alignItems: "center" },
  dot: {
    width: 7, height: 7, background: "#94a3b8", borderRadius: "50%",
    display: "inline-block",
    animation: "bounce 1s infinite"
  },
  errorBanner: { background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, padding: "10px 14px", fontSize: 13, color: "#991b1b", marginBottom: 12 },
  startHint: { textAlign: "center", color: "#64748b", padding: "32px 0 16px", fontSize: 14 },
  emptyState: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 40, background: "#f8fafc" },
  emptyIcon: { fontSize: 52, marginBottom: 16 },
  emptyTitle: { fontSize: 24, fontWeight: 700, color: "#111827", margin: "0 0 8px" },
  emptySubtitle: { fontSize: 14, color: "#6b7280", textAlign: "center", maxWidth: 400, lineHeight: 1.6, marginBottom: 32 },
  agentDiagram: { display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" },
  agentCard: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 14, padding: "20px 24px", textAlign: "center", minWidth: 160 },
  agentCardIcon: { fontSize: 28, marginBottom: 8 },
  agentCardName: { fontSize: 13, fontWeight: 700, color: "#1e293b", marginBottom: 4 },
  agentCardDesc: { fontSize: 12, color: "#64748b" }
};
