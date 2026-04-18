import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const VALID_EMAIL = "employee@insightiq.com";
  const VALID_PASSWORD = "password123";

  const handleLogin = (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    setTimeout(() => {
      if (email === VALID_EMAIL && password === VALID_PASSWORD) {
        localStorage.setItem("insightiq_auth", "true");
        localStorage.setItem("insightiq_user", "Rahul Agarwal");
        navigate("/dashboard");
      } else {
        setError("Invalid email or password. Please try again.");
      }
      setLoading(false);
    }, 800);
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>

        {/* Logo */}
        <div style={styles.logoRow}>
          <div style={styles.logoIcon}>
            <span style={styles.logoText}>IQ</span>
          </div>
          <div>
            <div style={styles.logoName}>InsightIQ</div>
            <div style={styles.logoSub}>Insurance CRM · Internal Portal</div>
          </div>
        </div>

        {/* Heading */}
        <h1 style={styles.heading}>Welcome back</h1>
        <p style={styles.subheading}>Sign in with your employee credentials</p>

        {/* Form */}
        <form onSubmit={handleLogin}>
          <div style={styles.fieldGroup}>
            <label style={styles.label}>Employee email</label>
            <input
              style={styles.input}
              type="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>Password</label>
            <input
              style={styles.input}
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && <p style={styles.error}>{error}</p>}

          <button
            type="submit"
            style={loading ? { ...styles.button, opacity: 0.7 } : styles.button}
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        {/* Demo hint */}
        <div style={styles.demoHint}>
          <p style={styles.demoText}>Demo credentials</p>
          <p style={styles.demoValue}>employee@insightiq.com / password123</p>
        </div>

        <p style={styles.footer}>For authorized personnel only · Internal use</p>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#faf9f6",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  card: {
    background: "#ffffff",
    borderRadius: "14px",
    border: "0.5px solid #e2e0d8",
    padding: "40px 36px",
    width: "380px",
    boxShadow: "0 2px 16px rgba(0,0,0,0.06)",
  },
  logoRow: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    marginBottom: "28px",
  },
  logoIcon: {
    width: "40px",
    height: "40px",
    background: "#1A56DB",
    borderRadius: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: "15px",
  },
  logoName: {
    fontSize: "17px",
    fontWeight: "600",
    color: "#1a1a18",
  },
  logoSub: {
    fontSize: "11px",
    color: "#888780",
    marginTop: "1px",
  },
  heading: {
    fontSize: "22px",
    fontWeight: "600",
    color: "#1a1a18",
    marginBottom: "4px",
  },
  subheading: {
    fontSize: "13px",
    color: "#888780",
    marginBottom: "24px",
  },
  fieldGroup: {
    marginBottom: "16px",
  },
  label: {
    display: "block",
    fontSize: "12px",
    fontWeight: "500",
    color: "#5a5a54",
    marginBottom: "6px",
  },
  input: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: "8px",
    border: "0.5px solid #d1cfc7",
    background: "#faf9f6",
    fontSize: "14px",
    color: "#1a1a18",
    outline: "none",
    boxSizing: "border-box",
  },
  error: {
    fontSize: "13px",
    color: "#A32D2D",
    background: "#FCEBEB",
    padding: "8px 12px",
    borderRadius: "8px",
    marginBottom: "12px",
  },
  button: {
    width: "100%",
    padding: "11px",
    background: "#1A56DB",
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    fontSize: "14px",
    fontWeight: "500",
    cursor: "pointer",
    marginTop: "4px",
  },
  demoHint: {
    marginTop: "20px",
    padding: "10px 14px",
    background: "#f0f4ff",
    borderRadius: "8px",
    border: "0.5px solid #c7d7f7",
  },
  demoText: {
    fontSize: "11px",
    color: "#4a6fa5",
    fontWeight: "500",
    marginBottom: "2px",
  },
  demoValue: {
    fontSize: "12px",
    color: "#1A56DB",
    fontFamily: "monospace",
  },
  footer: {
    fontSize: "11px",
    color: "#aaa9a0",
    textAlign: "center",
    marginTop: "20px",
  },
};