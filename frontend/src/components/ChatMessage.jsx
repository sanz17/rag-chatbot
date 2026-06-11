import ReactMarkdown from "react-markdown";

export default function ChatMessage({ message }) {
  const isUser = message.role === "user";
  const sources = (() => {
    try {
      return typeof message.sources === "string"
        ? JSON.parse(message.sources)
        : message.sources || [];
    } catch { return []; }
  })();

  return (
    <div style={{ ...styles.wrapper, justifyContent: isUser ? "flex-end" : "flex-start" }}>
      {/* Avatar */}
      {!isUser && <div style={styles.avatar}>🤖</div>}

      <div style={{ maxWidth: "72%", display: "flex", flexDirection: "column", alignItems: isUser ? "flex-end" : "flex-start" }}>
        {/* Bubble */}
        <div style={{ ...styles.bubble, ...(isUser ? styles.userBubble : styles.botBubble) }}>
          {isUser ? (
            <p style={styles.userText}>{message.content}</p>
          ) : (
            <div style={styles.markdownWrapper}>
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          )}
        </div>

        {/* Metadata for bot messages */}
        {!isUser && (sources.length > 0 || message.confidence > 0) && (
          <div style={styles.meta}>
            {message.confidence > 0 && (
              <span style={styles.confidenceBadge}>
                {(message.confidence * 100).toFixed(0)}% confidence
              </span>
            )}
            {message.chunks_used > 0 && (
              <span style={styles.chunkBadge}>{message.chunks_used} chunks used</span>
            )}
          </div>
        )}

        {/* Sources */}
        {!isUser && sources.length > 0 && (
          <div style={styles.sourcesBox}>
            <div style={styles.sourcesTitle}>📎 Sources</div>
            {sources.map((s, i) => (
              <div key={i} style={styles.sourceItem}>
                <span style={styles.sourceName}>
                  {s.filename} {s.page ? `— p.${s.page}` : ""}
                </span>
                {s.snippet && (
                  <span style={styles.sourceSnippet}>{s.snippet}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {isUser && <div style={styles.userAvatar}>👤</div>}
    </div>
  );
}

const styles = {
  wrapper: { display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 20 },
  avatar: { width: 32, height: 32, background: "#1e40af", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0, marginTop: 4 },
  userAvatar: { width: 32, height: 32, background: "#065f46", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0, marginTop: 4 },
  bubble: { borderRadius: 14, padding: "11px 15px", lineHeight: 1.6, fontSize: 14 },
  userBubble: { background: "#1d4ed8", color: "#fff", borderBottomRightRadius: 4 },
  botBubble: { background: "#fff", color: "#111827", borderBottomLeftRadius: 4, border: "1px solid #e5e7eb", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" },
  userText: { margin: 0 },
  markdownWrapper: { fontSize: 14, lineHeight: 1.7 },
  meta: { display: "flex", gap: 6, marginTop: 5, flexWrap: "wrap" },
  confidenceBadge: { fontSize: 11, background: "#dcfce7", color: "#166534", borderRadius: 20, padding: "2px 8px", fontWeight: 600 },
  chunkBadge: { fontSize: 11, background: "#dbeafe", color: "#1e40af", borderRadius: 20, padding: "2px 8px", fontWeight: 600 },
  sourcesBox: { marginTop: 8, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "10px 12px", maxWidth: 480 },
  sourcesTitle: { fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 6, letterSpacing: "0.04em", textTransform: "uppercase" },
  sourceItem: { marginBottom: 6, paddingBottom: 6, borderBottom: "1px solid #f1f5f9" },
  sourceName: { display: "block", fontSize: 12, fontWeight: 600, color: "#1e40af" },
  sourceSnippet: { display: "block", fontSize: 11, color: "#6b7280", marginTop: 2, lineHeight: 1.4 }
};
