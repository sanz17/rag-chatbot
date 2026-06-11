import { useState } from "react";

export default function AgentTrace({ trace = [] }) {
  const [open, setOpen] = useState(false);
  if (!trace || trace.length === 0) return null;

  const agentColors = {
    RetrievalAgent: { bg: "#eff6ff", border: "#bfdbfe", text: "#1e40af", icon: "🔍" },
    ContextEnrichmentAgent: { bg: "#f0fdf4", border: "#bbf7d0", text: "#166534", icon: "🧠" },
    GenerationAgent: { bg: "#fdf4ff", border: "#e9d5ff", text: "#6b21a8", icon: "✍️" }
  };

  const getAgent = (line) => {
    for (const [name, style] of Object.entries(agentColors)) {
      if (line.includes(name)) return { name, ...style };
    }
    return { bg: "#f9fafb", border: "#e5e7eb", text: "#374151", icon: "🔧", name: "Agent" };
  };

  return (
    <div style={styles.wrapper}>
      <button style={styles.toggleBtn} onClick={() => setOpen(o => !o)}>
        {open ? "▼" : "▶"} Agent Trace ({trace.length} steps)
      </button>
      {open && (
        <div style={styles.traceList}>
          {trace.map((line, i) => {
            const agent = getAgent(line);
            return (
              <div key={i} style={{ ...styles.traceItem, background: agent.bg, borderColor: agent.border }}>
                <span style={styles.icon}>{agent.icon}</span>
                <span style={{ ...styles.agentName, color: agent.text }}>{agent.name}</span>
                <span style={styles.traceText}>
                  {line.replace(`[${agent.name}] `, "")}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const styles = {
  wrapper: { marginTop: 6, marginLeft: 42 },
  toggleBtn: { background: "none", border: "none", cursor: "pointer", fontSize: 11, color: "#94a3b8", padding: 0, fontWeight: 500 },
  traceList: { marginTop: 8, display: "flex", flexDirection: "column", gap: 6 },
  traceItem: { display: "flex", alignItems: "flex-start", gap: 6, padding: "7px 10px", border: "1px solid", borderRadius: 8, flexWrap: "wrap" },
  icon: { fontSize: 13, flexShrink: 0 },
  agentName: { fontSize: 11, fontWeight: 700, flexShrink: 0, marginRight: 4 },
  traceText: { fontSize: 11, color: "#475569", lineHeight: 1.5, flex: 1, wordBreak: "break-word" }
};
