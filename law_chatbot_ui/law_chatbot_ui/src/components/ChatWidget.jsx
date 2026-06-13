// src/components/ChatWidget.jsx
import { useState, useEffect } from "react";
import { useAuth } from "../auth/AuthContext";
import { loadHistory, saveHistory, clearHistory } from "../utils/chatHistory";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिंदी" },
  { code: "mr", label: "मराठी" },
];

export default function ChatWidget() {
  const { user } = useAuth();
  const userId = user?.id || null;

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [language, setLanguage] = useState("en");
  const [historyLoading, setHistoryLoading] = useState(true);

  // === LOAD HISTORY — from Firestore (logged in) or localStorage (guest) ===
  useEffect(() => {
    setHistoryLoading(true);
    setMessages([]); // clear while loading new user's history
    loadHistory(userId)
      .then(msgs => setMessages(msgs || []))
      .catch(() => setMessages([]))
      .finally(() => setHistoryLoading(false));
  }, [userId]); // re-runs when user logs in or out

  // === SAVE HISTORY after every change ===
  useEffect(() => {
    if (historyLoading) return; // don't save during initial load
    saveHistory(userId, messages);
  }, [messages, userId]);

  // === SEND MESSAGE ===
  const send = async () => {
    if (!input.trim() || loading) return;

    const userMsg = { role: "user", content: input, timestamp: Date.now() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: input, language }),
      });
      const data = await res.json();
      const aiMsg = {
        role: "ai",
        content: data.response,
        domain: data.domain || null,
        timestamp: Date.now(),
      };
      setMessages([...newMessages, aiMsg]);
    } catch (err) {
      const errorMsg = { role: "ai", content: "Server error. Try again.", timestamp: Date.now() };
      setMessages([...newMessages, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  // === CLEAR HISTORY ===
  const handleClearHistory = async () => {
    if (confirm("Delete all chat history?")) {
      await clearHistory(userId);
      setMessages([]);
      setShowHistory(false);
    }
  };

  return (
    <div className="chat-container">
      {/* HEADER */}
      <div className="chat-header-pro">
        <div className="header-left">
          <div className="avatar">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 18a8 8 0 110-16 8 8 0 010 16zm-1-9h2v6h-2v-6zm1 8h.01"/>
            </svg>
          </div>
          <div>
            <h3>AI Legal Assistant</h3>
            <p className="status">
              {user ? `${user.email}` : "Guest"} • Online
            </p>
          </div>
        </div>
        <div className="header-right">
          <div className="lang-selector">
            {LANGUAGES.map(lang => (
              <button
                key={lang.code}
                className={`lang-btn${language === lang.code ? " active" : ""}`}
                onClick={() => setLanguage(lang.code)}
                title={lang.label}
              >
                {lang.label}
              </button>
            ))}
          </div>
          <button className="history-btn-pro" onClick={() => setShowHistory(true)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            History
          </button>
        </div>
      </div>

      {/* MESSAGES */}
      <div className="messages-pro">
        {historyLoading ? (
          <div className="empty-state">
            <p>Loading your history...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="empty-state">
            <div className="icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M8 12h.01M12 12h.01M16 12h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <p>Ask your first legal question to begin.</p>
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className={`msg-pro ${m.role}`}>
              <div className="msg-bubble">
                <div className="msg-text">{m.content}</div>
                {m.domain && <span className="domain-tag">[{m.domain}]</span>}
                <div className="msg-time">
                  {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))
        )}
        {loading && (
          <div className="msg-pro ai">
            <div className="msg-bubble">
              <div className="typing">
                <span></span><span></span><span></span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* INPUT */}
      <div className="input-bar-pro">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyPress={e => e.key === "Enter" && !e.shiftKey && send()}
          placeholder="Type your legal question..."
          disabled={loading}
        />
        <button onClick={send} disabled={loading || !input.trim()} className="send-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/>
          </svg>
        </button>
      </div>

      {/* HISTORY MODAL */}
      {showHistory && (
        <div className="modal-overlay-pro" onClick={() => setShowHistory(false)}>
          <div className="history-modal-pro" onClick={e => e.stopPropagation()}>
            <div className="modal-header-pro">
              <h3>Chat History</h3>
              <button className="close-btn-pro" onClick={() => setShowHistory(false)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 18L18 6M6 6l12 12"/>
                </svg>
              </button>
            </div>
            <div className="modal-body-pro">
              {messages.length === 0 ? (
                <div className="empty-history">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
                  </svg>
                  <p>No history yet.</p>
                </div>
              ) : (
                messages.map((m, i) => (
                  <div key={i} className={`history-entry ${m.role}`}>
                    <div className="entry-header">
                      <div className="entry-sender">
                        {m.role === "user" ? (
                          <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 18a8 8 0 110-16 8 8 0 010 16zm-1-9h2v6h-2v-6zm1 8h.01"/>
                          </svg>
                        )}
                        <strong>{m.role === "user" ? "You" : "AI"}</strong>
                      </div>
                      <span className="entry-time">
                        {new Date(m.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <div className="entry-content">{m.content}</div>
                    {m.domain && <span className="domain-tag-pro">[{m.domain}]</span>}
                  </div>
                ))
              )}
            </div>
            {messages.length > 0 && (
              <div className="modal-footer-pro">
                <button className="clear-all-btn-pro" onClick={handleClearHistory}>
                  Clear All
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
