import { useState, useRef, useEffect } from "react";

export default function ChatBox({ customer, onCustomerUpdated }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    setMessages([]);
  }, [customer?.email]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async () => {
    const question = input.trim();
    if (!question || !customer || loading) return;

    const userMsg = { role: "user", content: question };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: customer.email,
          question: question,
          history: messages,
          agent: localStorage.getItem("insightiq_user") || "Agent",
        }),
      });

      const data = await res.json();
      const aiMsg = { role: "ai", content: data.answer, pending: data.pending_action || null };
      setMessages([...updatedMessages, aiMsg]);
    } catch (err) {
      setMessages([
        ...updatedMessages,
        {
          role: "ai",
          content:
            "I'm receiving too many requests right now. Please wait 30 seconds and try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Agent clicked Confirm or Cancel on a proposed database change
  const resolvePending = async (index, confirmed) => {
    const token = messages[index]?.pending?.token;
    if (!token) return;

    // Remove the buttons straight away so a double click cannot submit twice
    setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, pending: null } : m)));

    if (!confirmed) {
      setMessages((prev) => [
        ...prev,
        { role: "ai", content: "Okay, I've cancelled that change. Nothing was updated." },
      ]);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("http://localhost:8000/chat/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Update failed");

      setMessages((prev) => [...prev, { role: "ai", content: data.answer }]);
      if (data.customer && onCustomerUpdated) onCustomerUpdated(data.customer);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "ai", content: `The update was not applied. ${err.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const suggestedQuestions = [
    "What policies does this customer have?",
    "Is the premium overdue?",
    "What investments does this customer hold?",
    "Give me a full summary of this customer.",
  ];

  if (!customer) {
    return (
      <div style={styles.lockedState}>
        <div style={styles.lockIcon}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#b4b2a9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>
        <p style={styles.lockTitle}>Chat is locked</p>
        <p style={styles.lockText}>Load a customer first by entering their email on the left</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>

      {/* Chat header */}
      <div style={styles.header}>
        <div>
          <div style={styles.headerTitle}>InsightIQ Assistant</div>
          <div style={styles.headerSub}>
            Loaded: <strong>{customer.name}</strong> · {customer.customer_id}
          </div>
        </div>
        <div style={styles.onlineDot} />
      </div>

      {/* Messages area */}
      <div style={styles.messages}>

        {/* Welcome message */}
        {messages.length === 0 && (
          <div style={styles.welcomeWrap}>
            <div style={styles.aiMsg}>
              <div style={styles.aiBubble}>
                Hi! I've loaded <strong>{customer.name}'s</strong> profile.
                You can ask me anything about their policies, premiums, or investments.
              </div>
            </div>

            {/* Suggested questions */}
            <div style={styles.suggestionsWrap}>
              <p style={styles.suggestLabel}>Try asking:</p>
              <div style={styles.suggestions}>
                {suggestedQuestions.map((q, i) => (
                  <button
                    key={i}
                    style={styles.suggestionBtn}
                    onClick={() => {
                      setInput(q);
                    }}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Message bubbles */}
        {messages.map((msg, i) => (
          <div
            key={i}
            style={msg.role === "user" ? styles.userMsgWrap : styles.aiMsgWrap}
          >
            <div style={styles.msgLabel}>
              {msg.role === "user" ? "You" : "InsightIQ"}
            </div>
            <div style={msg.role === "user" ? styles.userBubble : styles.aiBubble}>
              {msg.content}
              {msg.pending && (
                <div style={styles.confirmRow}>
                  <button
                    style={styles.confirmBtn}
                    onClick={() => resolvePending(i, true)}
                    disabled={loading}
                  >
                    Confirm update
                  </button>
                  <button
                    style={styles.cancelBtn}
                    onClick={() => resolvePending(i, false)}
                    disabled={loading}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div style={styles.aiMsgWrap}>
            <div style={styles.msgLabel}>InsightIQ</div>
            <div style={styles.aiBubble}>
              <div style={styles.typingDots}>
                <span style={{ ...styles.dot, animationDelay: "0s" }} />
                <span style={{ ...styles.dot, animationDelay: "0.2s" }} />
                <span style={{ ...styles.dot, animationDelay: "0.4s" }} />
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div style={styles.inputBar}>
        <input
          style={styles.input}
          type="text"
          placeholder="Ask anything about this customer..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={loading}
        />
        <button
          style={loading || !input.trim() ? { ...styles.sendBtn, opacity: 0.5 } : styles.sendBtn}
          onClick={sendMessage}
          disabled={loading || !input.trim()}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="white">
            <path d="M2 21l21-9L2 3v7l15 2-15 2z" />
          </svg>
        </button>
      </div>

      {/* Typing animation styles */}
      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
          40% { transform: translateY(-5px); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

const styles = {
  container: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  lockedState: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    padding: "40px",
    textAlign: "center",
    background: "#faf9f6",
  },
  lockIcon: {
    marginBottom: "12px",
    opacity: 0.6,
  },
  lockTitle: {
    fontSize: "14px",
    fontWeight: "500",
    color: "#5a5a54",
    marginBottom: "6px",
  },
  lockText: {
    fontSize: "12px",
    color: "#aaa9a0",
    lineHeight: "1.6",
  },
  header: {
    padding: "12px 18px",
    borderBottom: "0.5px solid #e2e0d8",
    background: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#1a1a18",
  },
  headerSub: {
    fontSize: "11px",
    color: "#888780",
    marginTop: "2px",
  },
  onlineDot: {
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    background: "#3B6D11",
  },
  messages: {
    flex: 1,
    overflowY: "auto",
    padding: "16px 18px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    background: "#faf9f6",
  },
  welcomeWrap: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  userMsgWrap: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
  },
  aiMsgWrap: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
  },
  aiMsg: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
  },
  msgLabel: {
    fontSize: "10px",
    color: "#aaa9a0",
    marginBottom: "3px",
    paddingLeft: "2px",
    paddingRight: "2px",
  },
  userBubble: {
    background: "#1A56DB",
    color: "#ffffff",
    padding: "10px 14px",
    borderRadius: "14px",
    borderBottomRightRadius: "3px",
    fontSize: "13px",
    lineHeight: "1.5",
    maxWidth: "75%",
  },
  aiBubble: {
    background: "#ffffff",
    color: "#1a1a18",
    padding: "10px 14px",
    borderRadius: "14px",
    borderBottomLeftRadius: "3px",
    fontSize: "13px",
    lineHeight: "1.5",
    maxWidth: "80%",
    border: "0.5px solid #e2e0d8",
  },
  suggestionsWrap: {
    marginTop: "4px",
  },
  suggestLabel: {
    fontSize: "11px",
    color: "#aaa9a0",
    marginBottom: "6px",
  },
  suggestions: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  suggestionBtn: {
    background: "#ffffff",
    border: "0.5px solid #d1cfc7",
    borderRadius: "8px",
    padding: "8px 12px",
    fontSize: "12px",
    color: "#1A56DB",
    cursor: "pointer",
    textAlign: "left",
    transition: "background 0.15s",
  },
  confirmRow: {
    display: "flex",
    gap: "8px",
    marginTop: "10px",
  },
  confirmBtn: {
    background: "#1A56DB",
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    padding: "6px 12px",
    fontSize: "12px",
    fontWeight: "500",
    cursor: "pointer",
  },
  cancelBtn: {
    background: "#ffffff",
    color: "#5a5a54",
    border: "0.5px solid #d1cfc7",
    borderRadius: "8px",
    padding: "6px 12px",
    fontSize: "12px",
    cursor: "pointer",
  },
  typingDots: {
    display: "flex",
    gap: "4px",
    alignItems: "center",
    height: "16px",
  },
  dot: {
    width: "6px",
    height: "6px",
    borderRadius: "50%",
    background: "#aaa9a0",
    display: "inline-block",
    animation: "bounce 1.2s infinite ease-in-out",
  },
  inputBar: {
    display: "flex",
    gap: "8px",
    padding: "12px 16px",
    background: "#ffffff",
    borderTop: "0.5px solid #e2e0d8",
    alignItems: "center",
  },
  input: {
    flex: 1,
    padding: "9px 14px",
    borderRadius: "22px",
    border: "0.5px solid #d1cfc7",
    background: "#faf9f6",
    fontSize: "13px",
    color: "#1a1a18",
    outline: "none",
  },
  sendBtn: {
    width: "36px",
    height: "36px",
    borderRadius: "50%",
    background: "#1A56DB",
    border: "none",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
};