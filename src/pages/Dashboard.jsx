import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import CustomerPanel from "../components/CustomerPanel";
import ChatBox from "../components/ChatBox";
import PDFSummarizer from "../components/PDFSummarizer";

export default function Dashboard() {
  const navigate = useNavigate();
  const [emailInput, setEmailInput] = useState("");
  const [customer, setCustomer] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [activeTab, setActiveTab] = useState("chat");
  const userName = localStorage.getItem("insightiq_user") || "Agent";

  useEffect(() => {
    const auth = localStorage.getItem("insightiq_auth");
    if (!auth) navigate("/");
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("insightiq_auth");
    localStorage.removeItem("insightiq_user");
    navigate("/");
  };

  const handleSearch = async () => {
    const email = emailInput.trim().toLowerCase();
    if (!email) return;

    setSearching(true);
    setSearchError("");
    setCustomer(null);

    try {
      const res = await fetch("http://localhost:8000/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (res.status === 404) {
        setSearchError("No customer found with this email address.");
        setSearching(false);
        return;
      }

      const data = await res.json();
      setCustomer(data);
      setActiveTab("chat");
    } catch (err) {
      setSearchError("Could not connect to server. Make sure the backend is running.");
    } finally {
      setSearching(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSearch();
  };

  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  return (
    <div style={styles.page}>

      {/* Top navbar */}
      <div style={styles.navbar}>
        <div style={styles.navLeft}>
          <div style={styles.logoIcon}>
            <span style={styles.logoText}>IQ</span>
          </div>
          <div>
            <span style={styles.logoName}>InsightIQ</span>
            <span style={styles.logoDivider}>·</span>
            <span style={styles.logoSub}>Insurance CRM</span>
          </div>
        </div>

        {/* Search bar */}
        <div style={styles.searchWrap}>
          <div style={styles.searchIcon}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="#888780" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </div>
          <input
            style={styles.searchInput}
            type="email"
            placeholder="Enter customer email to search..."
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            style={searching ? { ...styles.searchBtn, opacity: 0.7 } : styles.searchBtn}
            onClick={handleSearch}
            disabled={searching}
          >
            {searching ? "Searching..." : "Search"}
          </button>
        </div>

        <div style={styles.navRight}>
          <div style={styles.avatar}>{initials}</div>
          <div style={styles.userInfo}>
            <div style={styles.userName}>{userName}</div>
            <div style={styles.userRole}>Agent</div>
          </div>
          <button style={styles.logoutBtn} onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </div>

      {/* Search error */}
      {searchError && (
        <div style={styles.errorBar}>
          <span>{searchError}</span>
          <button style={styles.errorClose} onClick={() => setSearchError("")}>✕</button>
        </div>
      )}

      {/* Customer loaded success bar */}
      {customer && (
        <div style={styles.successBar}>
          <span style={styles.successDot} />
          <span>Customer loaded: <strong>{customer.name}</strong> ({customer.customer_id})</span>
        </div>
      )}

      {/* Main body */}
      <div style={styles.body}>

        {/* Left sidebar */}
        <div style={styles.sidebar}>
          <CustomerPanel customer={customer} />
        </div>

        {/* Right panel */}
        <div style={styles.rightPanel}>

          {/* Tab bar */}
          <div style={styles.tabBar}>
            <button
              style={activeTab === "chat" ? styles.tabActive : styles.tab}
              onClick={() => setActiveTab("chat")}
            >
              💬 Customer Chat
            </button>
            <button
              style={activeTab === "pdf" ? styles.tabActive : styles.tab}
              onClick={() => setActiveTab("pdf")}
            >
              📄 PDF Summarizer
            </button>
          </div>

          {/* Tab content */}
          <div style={styles.tabContent}>
            {activeTab === "chat" && (
              <ChatBox customer={customer} onCustomerUpdated={setCustomer} />
            )}
            {activeTab === "pdf" && (
              <PDFSummarizer />
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    height: "100vh",
    display: "flex",
    flexDirection: "column",
    background: "#faf9f6",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    overflow: "hidden",
  },
  navbar: {
    height: "56px",
    background: "#ffffff",
    borderBottom: "0.5px solid #e2e0d8",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "0 20px",
    gap: "16px",
    flexShrink: 0,
  },
  navLeft: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    flexShrink: 0,
  },
  logoIcon: {
    width: "30px",
    height: "30px",
    background: "#1A56DB",
    borderRadius: "8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: "12px",
  },
  logoName: {
    fontSize: "15px",
    fontWeight: "600",
    color: "#1a1a18",
  },
  logoDivider: {
    color: "#d1cfc7",
    margin: "0 6px",
  },
  logoSub: {
    fontSize: "13px",
    color: "#888780",
  },
  searchWrap: {
    flex: 1,
    maxWidth: "480px",
    display: "flex",
    alignItems: "center",
    background: "#faf9f6",
    border: "0.5px solid #d1cfc7",
    borderRadius: "22px",
    padding: "0 6px 0 12px",
    gap: "8px",
  },
  searchIcon: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
  },
  searchInput: {
    flex: 1,
    border: "none",
    background: "transparent",
    fontSize: "13px",
    color: "#1a1a18",
    outline: "none",
    padding: "8px 0",
  },
  searchBtn: {
    background: "#1A56DB",
    color: "#ffffff",
    border: "none",
    borderRadius: "18px",
    padding: "6px 14px",
    fontSize: "12px",
    fontWeight: "500",
    cursor: "pointer",
    flexShrink: 0,
  },
  navRight: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    flexShrink: 0,
  },
  avatar: {
    width: "30px",
    height: "30px",
    borderRadius: "50%",
    background: "#E6F1FB",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "11px",
    fontWeight: "600",
    color: "#185FA5",
  },
  userInfo: {
    display: "flex",
    flexDirection: "column",
  },
  userName: {
    fontSize: "12px",
    fontWeight: "500",
    color: "#1a1a18",
    lineHeight: "1.3",
  },
  userRole: {
    fontSize: "10px",
    color: "#888780",
  },
  logoutBtn: {
    background: "transparent",
    border: "0.5px solid #d1cfc7",
    borderRadius: "6px",
    padding: "5px 10px",
    fontSize: "12px",
    color: "#5a5a54",
    cursor: "pointer",
  },
  errorBar: {
    background: "#FCEBEB",
    borderBottom: "0.5px solid #f0c0c0",
    padding: "8px 20px",
    fontSize: "13px",
    color: "#A32D2D",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexShrink: 0,
  },
  errorClose: {
    background: "transparent",
    border: "none",
    color: "#A32D2D",
    cursor: "pointer",
    fontSize: "13px",
  },
  successBar: {
    background: "#EAF3DE",
    borderBottom: "0.5px solid #c0dda0",
    padding: "7px 20px",
    fontSize: "12px",
    color: "#3B6D11",
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexShrink: 0,
  },
  successDot: {
    width: "7px",
    height: "7px",
    borderRadius: "50%",
    background: "#3B6D11",
    flexShrink: 0,
  },
  body: {
    flex: 1,
    display: "flex",
    overflow: "hidden",
  },
  sidebar: {
    width: "280px",
    flexShrink: 0,
    background: "#ffffff",
    borderRight: "0.5px solid #e2e0d8",
    overflowY: "auto",
  },
  rightPanel: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },
  tabBar: {
    display: "flex",
    gap: "0",
    background: "#ffffff",
    borderBottom: "0.5px solid #e2e0d8",
    padding: "0 16px",
    flexShrink: 0,
  },
  tab: {
    padding: "12px 16px",
    fontSize: "13px",
    color: "#888780",
    background: "transparent",
    border: "none",
    borderBottom: "2px solid transparent",
    cursor: "pointer",
    fontWeight: "400",
  },
  tabActive: {
    padding: "12px 16px",
    fontSize: "13px",
    color: "#1A56DB",
    background: "transparent",
    border: "none",
    borderBottom: "2px solid #1A56DB",
    cursor: "pointer",
    fontWeight: "600",
  },
  tabContent: {
    flex: 1,
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
  },
};