import { useState, useEffect } from "react";
import {
  createSession, listSessions, deleteSession,
  uploadDocument, listDocuments, getDocStats
} from "../utils/api";

export default function Sidebar({ activeSession, onSelectSession }) {
  const [sessions, setSessions] = useState([]);
  const [docs, setDocs] = useState([]);
  const [stats, setStats] = useState({ documents_uploaded: 0, total_chunks_indexed: 0 });
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadMsg, setUploadMsg] = useState("");
  const [tab, setTab] = useState("chats"); // "chats" | "docs"

  useEffect(() => {
    loadSessions();
    loadDocs();
  }, []);

  const loadSessions = async () => {
    try {
      const data = await listSessions();
      setSessions(data);
    } catch (e) { console.error(e); }
  };

  const loadDocs = async () => {
    try {
      const [docList, docStats] = await Promise.all([listDocuments(), getDocStats()]);
      setDocs(docList);
      setStats(docStats);
    } catch (e) { console.error(e); }
  };

  const handleNewChat = async () => {
    const session = await createSession();
    setSessions(prev => [session, ...prev]);
    onSelectSession(session.id);
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    await deleteSession(id);
    setSessions(prev => prev.filter(s => s.id !== id));
    if (activeSession === id) onSelectSession(null);
  };

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    setUploadProgress(0);
    setUploadMsg("");
    try {
      const result = await uploadDocument(file, setUploadProgress);
      setUploadMsg(`✅ ${result.filename} — ${result.chunks_indexed} chunks indexed`);
      loadDocs();
    } catch (err) {
      setUploadMsg("❌ " + (err.response?.data?.detail || "Upload failed"));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <aside style={styles.sidebar}>
      {/* Header */}
      <div style={styles.sidebarHeader}>
        <div style={styles.logo}>
          <span style={styles.logoIcon}>🤖</span>
          <span style={styles.logoText}>RAG Chat</span>
        </div>
        <button style={styles.newChatBtn} onClick={handleNewChat}>+ New Chat</button>
      </div>

      {/* Tabs */}
      <div style={styles.tabs}>
        {["chats", "docs"].map(t => (
          <button
            key={t}
            style={{ ...styles.tab, ...(tab === t ? styles.activeTab : {}) }}
            onClick={() => setTab(t)}
          >
            {t === "chats" ? "💬 Chats" : "📄 Documents"}
          </button>
        ))}
      </div>

      {/* Tab: Chats */}
      {tab === "chats" && (
        <div style={styles.sessionList}>
          {sessions.length === 0 && (
            <p style={styles.emptyHint}>No chats yet. Click "+ New Chat" to start.</p>
          )}
          {sessions.map(s => (
            <div
              key={s.id}
              style={{
                ...styles.sessionItem,
                ...(activeSession === s.id ? styles.activeSession : {})
              }}
              onClick={() => onSelectSession(s.id)}
            >
              <span style={styles.sessionTitle}>{s.title || "New Chat"}</span>
              <button
                style={styles.deleteBtn}
                onClick={e => handleDelete(e, s.id)}
                title="Delete"
              >✕</button>
            </div>
          ))}
        </div>
      )}

      {/* Tab: Documents */}
      {tab === "docs" && (
        <div style={styles.docsPanel}>
          <div style={styles.statsRow}>
            <div style={styles.statBox}>
              <div style={styles.statNum}>{stats.documents_uploaded}</div>
              <div style={styles.statLabel}>PDFs</div>
            </div>
            <div style={styles.statBox}>
              <div style={styles.statNum}>{stats.total_chunks_indexed}</div>
              <div style={styles.statLabel}>Chunks</div>
            </div>
          </div>

          <label style={styles.uploadLabel}>
            {uploading ? `Uploading… ${uploadProgress}%` : "📤 Upload PDF"}
            <input type="file" accept=".pdf" style={{ display: "none" }} onChange={handleUpload} />
          </label>

          {uploading && (
            <div style={styles.progressBar}>
              <div style={{ ...styles.progressFill, width: `${uploadProgress}%` }} />
            </div>
          )}
          {uploadMsg && <p style={styles.uploadMsg}>{uploadMsg}</p>}

          <div style={styles.docList}>
            {docs.map(d => (
              <div key={d.id} style={styles.docItem}>
                <div style={styles.docIcon}>📄</div>
                <div>
                  <div style={styles.docName}>{d.filename}</div>
                  <div style={styles.docMeta}>{d.total_chunks} chunks</div>
                </div>
              </div>
            ))}
            {docs.length === 0 && (
              <p style={styles.emptyHint}>No documents uploaded yet.</p>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}

const styles = {
  sidebar: { width: 260, background: "#111827", color: "#f9fafb", display: "flex", flexDirection: "column", height: "100vh", flexShrink: 0 },
  sidebarHeader: { padding: "16px 14px 10px", borderBottom: "1px solid #1f2937" },
  logo: { display: "flex", alignItems: "center", gap: 8, marginBottom: 12 },
  logoIcon: { fontSize: 20 },
  logoText: { fontWeight: 700, fontSize: 16, letterSpacing: "0.02em" },
  newChatBtn: { width: "100%", background: "#2563eb", color: "#fff", border: "none", borderRadius: 8, padding: "9px 0", fontSize: 13, fontWeight: 600, cursor: "pointer" },
  tabs: { display: "flex", borderBottom: "1px solid #1f2937" },
  tab: { flex: 1, padding: "10px 0", background: "none", border: "none", color: "#9ca3af", fontSize: 12, fontWeight: 500, cursor: "pointer" },
  activeTab: { color: "#f9fafb", borderBottom: "2px solid #2563eb" },
  sessionList: { flex: 1, overflowY: "auto", padding: "8px 6px" },
  sessionItem: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 10px", borderRadius: 7, cursor: "pointer", marginBottom: 3 },
  activeSession: { background: "#1f2937" },
  sessionTitle: { fontSize: 12, color: "#e5e7eb", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 },
  deleteBtn: { background: "none", border: "none", color: "#6b7280", cursor: "pointer", fontSize: 12, padding: "0 2px", flexShrink: 0 },
  emptyHint: { fontSize: 11, color: "#6b7280", textAlign: "center", marginTop: 20, lineHeight: 1.5 },
  docsPanel: { flex: 1, overflowY: "auto", padding: 12 },
  statsRow: { display: "flex", gap: 8, marginBottom: 12 },
  statBox: { flex: 1, background: "#1f2937", borderRadius: 8, padding: "10px 8px", textAlign: "center" },
  statNum: { fontSize: 22, fontWeight: 700, color: "#60a5fa" },
  statLabel: { fontSize: 11, color: "#9ca3af", marginTop: 2 },
  uploadLabel: { display: "block", textAlign: "center", background: "#1d4ed8", color: "#fff", borderRadius: 8, padding: "9px 0", fontSize: 12, fontWeight: 600, cursor: "pointer", marginBottom: 8 },
  progressBar: { height: 4, background: "#374151", borderRadius: 4, overflow: "hidden", marginBottom: 6 },
  progressFill: { height: "100%", background: "#3b82f6", transition: "width 0.2s" },
  uploadMsg: { fontSize: 11, color: "#9ca3af", marginBottom: 8, wordBreak: "break-word" },
  docList: { marginTop: 8 },
  docItem: { display: "flex", gap: 8, alignItems: "flex-start", padding: "8px 6px", borderBottom: "1px solid #1f2937" },
  docIcon: { fontSize: 16, flexShrink: 0, marginTop: 2 },
  docName: { fontSize: 12, color: "#e5e7eb", wordBreak: "break-word" },
  docMeta: { fontSize: 10, color: "#6b7280", marginTop: 2 }
};
