import React, { useState, useEffect, useRef } from "react";

// Point this at your deployed backend URL once you deploy (Railway/Render)
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

// Each visitor gets a random persistent ID stored in their browser
function getUserId() {
  let id = localStorage.getItem("companion_user_id");
  if (!id) {
    id = "user_" + Math.random().toString(36).slice(2) + Date.now();
    localStorage.setItem("companion_user_id", id);
  }
  return id;
}

export default function App() {
  const [userId] = useState(getUserId);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [paywallHit, setPaywallHit] = useState(false);
  const [freeRemaining, setFreeRemaining] = useState(null);
  const bottomRef = useRef(null);

  // Load past conversation on first visit
  useEffect(() => {
    fetch(`${API_URL}/api/history/${userId}`)
      .then(r => r.json())
      .then(data => setMessages(data.history || []))
      .catch(() => {});
  }, [userId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage() {
    if (!input.trim() || loading) return;
    const userMsg = { role: "user", content: input };
    setMessages(m => [...m, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, message: userMsg.content }),
      });

      if (res.status === 402) {
        setPaywallHit(true);
        setLoading(false);
        return;
      }

      const data = await res.json();
      setMessages(m => [...m, { role: "assistant", content: data.reply }]);
      setFreeRemaining(data.freeMessagesRemaining);
    } catch (err) {
      setMessages(m => [...m, { role: "assistant", content: "Hmm, I'm having trouble connecting. Try again in a moment." }]);
    } finally {
      setLoading(false);
    }
  }

  async function startCheckout() {
    const res = await fetch(`${API_URL}/api/create-checkout-session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
  }

  return (
    <div style={styles.page}>
      <div style={styles.chatWindow}>
        <div style={styles.header}>
          <div style={styles.avatar}>💬</div>
          <div>
            <div style={styles.name}>Your Companion</div>
            {freeRemaining !== null && (
              <div style={styles.subtext}>{freeRemaining} free messages left</div>
            )}
          </div>
        </div>

        <div style={styles.messages}>
          {messages.length === 0 && (
            <div style={styles.empty}>Say hi to start the conversation 👋</div>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              style={{
                ...styles.bubble,
                ...(m.role === "user" ? styles.userBubble : styles.botBubble),
              }}
            >
              {m.content}
            </div>
          ))}
          {loading && <div style={{ ...styles.bubble, ...styles.botBubble }}>...</div>}
          <div ref={bottomRef} />
        </div>

        {paywallHit ? (
          <div style={styles.paywall}>
            <p style={{ margin: "0 0 12px" }}>You've used all your free messages.</p>
            <button style={styles.subscribeBtn} onClick={startCheckout}>
              Subscribe to keep chatting
            </button>
          </div>
        ) : (
          <div style={styles.inputRow}>
            <input
              style={styles.input}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && sendMessage()}
              placeholder="Type a message..."
            />
            <button style={styles.sendBtn} onClick={sendMessage} disabled={loading}>
              Send
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    minHeight: "100vh",
    background: "#0f0f17",
    fontFamily: "'Inter', system-ui, sans-serif",
  },
  chatWindow: {
    width: "100%",
    maxWidth: "480px",
    height: "90vh",
    background: "#1a1a26",
    borderRadius: "20px",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "16px 20px",
    borderBottom: "1px solid #2a2a3a",
  },
  avatar: {
    width: "40px",
    height: "40px",
    borderRadius: "50%",
    background: "linear-gradient(135deg, #ff6b9d, #c66fbc)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "20px",
  },
  name: { color: "#fff", fontWeight: 600, fontSize: "16px" },
  subtext: { color: "#888", fontSize: "12px" },
  messages: {
    flex: 1,
    overflowY: "auto",
    padding: "20px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  empty: { color: "#666", textAlign: "center", marginTop: "40px" },
  bubble: {
    maxWidth: "75%",
    padding: "10px 14px",
    borderRadius: "16px",
    fontSize: "14px",
    lineHeight: 1.4,
    whiteSpace: "pre-wrap",
  },
  userBubble: {
    background: "#6f5cf0",
    color: "#fff",
    alignSelf: "flex-end",
    borderBottomRightRadius: "4px",
  },
  botBubble: {
    background: "#2a2a3a",
    color: "#eee",
    alignSelf: "flex-start",
    borderBottomLeftRadius: "4px",
  },
  inputRow: {
    display: "flex",
    gap: "8px",
    padding: "16px",
    borderTop: "1px solid #2a2a3a",
  },
  input: {
    flex: 1,
    background: "#2a2a3a",
    border: "none",
    borderRadius: "12px",
    padding: "12px 16px",
    color: "#fff",
    fontSize: "14px",
    outline: "none",
  },
  sendBtn: {
    background: "#6f5cf0",
    color: "#fff",
    border: "none",
    borderRadius: "12px",
    padding: "12px 20px",
    fontWeight: 600,
    cursor: "pointer",
  },
  paywall: {
    padding: "20px",
    textAlign: "center",
    borderTop: "1px solid #2a2a3a",
    color: "#fff",
  },
  subscribeBtn: {
    background: "linear-gradient(135deg, #ff6b9d, #c66fbc)",
    color: "#fff",
    border: "none",
    borderRadius: "12px",
    padding: "12px 28px",
    fontWeight: 600,
    fontSize: "14px",
    cursor: "pointer",
  },
};
