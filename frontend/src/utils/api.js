import axios from "axios";

const BASE = "http://localhost:8000";
const api = axios.create({ baseURL: BASE });

// ── Sessions ────────────────────────────────────────────
export const createSession = () =>
  api.post("/sessions/create", { title: "New Chat" }).then(r => r.data);

export const listSessions = () =>
  api.get("/sessions/list").then(r => r.data);

export const deleteSession = (id) =>
  api.delete(`/sessions/${id}`).then(r => r.data);

// ── Documents ───────────────────────────────────────────
export const uploadDocument = (file, onProgress) => {
  const form = new FormData();
  form.append("file", file);
  return api.post("/documents/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: e => onProgress && onProgress(Math.round((e.loaded * 100) / e.total))
  }).then(r => r.data);
};

export const listDocuments = () =>
  api.get("/documents/list").then(r => r.data);

export const getDocStats = () =>
  api.get("/documents/stats").then(r => r.data);

// ── Chat ────────────────────────────────────────────────
export const sendMessage = (session_id, question) =>
  api.post("/chat/message", { session_id, question }).then(r => r.data);

export const getChatHistory = (session_id) =>
  api.get(`/chat/history/${session_id}`).then(r => r.data);
