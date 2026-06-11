import { useState } from "react";
import Sidebar from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";

export default function App() {
  const [activeSession, setActiveSession] = useState(null);

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "Inter, system-ui, sans-serif" }}>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #f8fafc; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 3px; }
        .markdownWrapper p { margin-bottom: 8px; }
        .markdownWrapper ul { padding-left: 18px; margin-bottom: 8px; }
        .markdownWrapper li { margin-bottom: 3px; }
        .markdownWrapper code { background: #f1f5f9; padding: 1px 5px; border-radius: 4px; font-size: 12px; }
        .markdownWrapper pre { background: #1e293b; color: #e2e8f0; padding: 12px; border-radius: 8px; overflow-x: auto; margin: 8px 0; font-size: 12px; }
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.5; }
          40% { transform: translateY(-6px); opacity: 1; }
        }
      `}</style>

      <Sidebar
        activeSession={activeSession}
        onSelectSession={setActiveSession}
      />

      <main style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <ChatWindow sessionId={activeSession} />
      </main>
    </div>
  );
}
