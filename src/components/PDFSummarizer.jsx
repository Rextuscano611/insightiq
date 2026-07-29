import { useState } from "react";

export default function PDFSummarizer() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected && selected.type === "application/pdf") {
      setFile(selected);
      setError("");
      setSummary(null);
    } else {
      setError("Please select a valid PDF file.");
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped && dropped.type === "application/pdf") {
      setFile(dropped);
      setError("");
      setSummary(null);
    } else {
      setError("Please drop a valid PDF file.");
    }
  };

  const handleSummarize = async () => {
    if (!file) return;
    setLoading(true);
    setError("");
    setSummary(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("http://localhost:8000/summarize", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.detail || "Summarization failed.");
        setLoading(false);
        return;
      }

      const data = await res.json();
      setSummary(data);
    } catch (err) {
      setError("Could not connect to server. Make sure backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setSummary(null);
    setError("");
  };

  const parseSummary = (text) => {
    const sections = [
      { key: "POLICY OVERVIEW", icon: "📋", label: "Policy Overview" },
      { key: "KEY BENEFITS", icon: "✅", label: "Key Benefits" },
      { key: "WHAT IS NOT COVERED (EXCLUSIONS)", icon: "❌", label: "Exclusions" },
      { key: "CLAIM PROCESS", icon: "📝", label: "Claim Process" },
      { key: "PREMIUM AND PAYMENT", icon: "💰", label: "Premium & Payment" },
      { key: "TAX BENEFITS", icon: "🏦", label: "Tax Benefits" },
      { key: "IMPORTANT TERMS", icon: "⚠️", label: "Important Terms" },
    ];

    const result = [];
    for (let i = 0; i < sections.length; i++) {
      const current = sections[i];
      const next = sections[i + 1];
      const start = text.indexOf(current.key + ":");
      if (start === -1) continue;
      const contentStart = start + current.key.length + 1;
      const end = next ? text.indexOf(next.key + ":") : text.length;
      const content = text.slice(contentStart, end !== -1 ? end : text.length).trim();
      if (content) {
        result.push({ ...current, content });
      }
    }
    return result;
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.headerTitle}>📄 PDF Policy Summarizer</div>
        <div style={styles.headerSub}>
          Upload any insurance policy PDF and get an instant AI summary
        </div>
      </div>

      <div style={styles.body}>
        {!summary ? (
          <div style={styles.uploadSection}>
            {/* Drop zone */}
            <div
              style={{
                ...styles.dropZone,
                ...(dragOver ? styles.dropZoneActive : {}),
              }}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => document.getElementById("pdf-input").click()}
            >
              <div style={styles.dropIcon}>📄</div>
              {file ? (
                <>
                  <div style={styles.fileName}>{file.name}</div>
                  <div style={styles.fileSize}>
                    {(file.size / 1024).toFixed(1)} KB
                  </div>
                </>
              ) : (
                <>
                  <div style={styles.dropTitle}>
                    Click or drag & drop a PDF here
                  </div>
                  <div style={styles.dropSub}>
                    Supports any insurance policy PDF up to 10MB
                  </div>
                </>
              )}
              <input
                id="pdf-input"
                type="file"
                accept=".pdf"
                style={{ display: "none" }}
                onChange={handleFileChange}
              />
            </div>

            {error && <div style={styles.errorBox}>{error}</div>}

            <div style={styles.btnRow}>
              {file && (
                <button style={styles.resetBtn} onClick={handleReset}>
                  Clear
                </button>
              )}
              <button
                style={
                  !file || loading
                    ? { ...styles.summarizeBtn, opacity: 0.5 }
                    : styles.summarizeBtn
                }
                onClick={handleSummarize}
                disabled={!file || loading}
              >
                {loading ? "Analyzing PDF..." : "Summarize Policy"}
              </button>
            </div>

            {loading && (
              <div style={styles.loadingWrap}>
                <div style={styles.loadingText}>
                  AI is reading and analyzing the document...
                </div>
                <div style={styles.loadingBar}>
                  <div style={styles.loadingFill} />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={styles.summarySection}>
            {/* Summary header */}
            <div style={styles.summaryHeader}>
              <div>
                <div style={styles.summaryTitle}>
                  ✅ Summary Complete
                </div>
                <div style={styles.summaryMeta}>
                  {summary.filename} · {summary.pages} pages
                </div>
              </div>
              <button style={styles.newBtn} onClick={handleReset}>
                Upload New PDF
              </button>
            </div>

            {/* Parsed sections */}
            <div style={styles.sections}>
              {parseSummary(summary.summary).map((section, i) => (
                <div key={i} style={styles.sectionCard}>
                  <div style={styles.sectionTitle}>
                    {section.icon} {section.label}
                  </div>
                  <div style={styles.sectionContent}>
                    {section.content}
                  </div>
                </div>
              ))}

              {/* Fallback if parsing fails */}
              {parseSummary(summary.summary).length === 0 && (
                <div style={styles.sectionCard}>
                  <div style={styles.sectionContent}>
                    {summary.summary}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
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
    background: "#faf9f6",
  },
  header: {
    padding: "14px 20px",
    background: "#ffffff",
    borderBottom: "0.5px solid #e2e0d8",
  },
  headerTitle: {
    fontSize: "15px",
    fontWeight: "600",
    color: "#1a1a18",
    marginBottom: "2px",
  },
  headerSub: {
    fontSize: "12px",
    color: "#888780",
  },
  body: {
    flex: 1,
    overflowY: "auto",
    padding: "24px",
  },
  uploadSection: {
    maxWidth: "520px",
    margin: "0 auto",
  },
  dropZone: {
    border: "1.5px dashed #d1cfc7",
    borderRadius: "12px",
    padding: "40px 24px",
    textAlign: "center",
    cursor: "pointer",
    background: "#ffffff",
    marginBottom: "16px",
    transition: "all 0.15s",
  },
  dropZoneActive: {
    border: "1.5px dashed #1A56DB",
    background: "#f0f4ff",
  },
  dropIcon: {
    fontSize: "40px",
    marginBottom: "12px",
  },
  dropTitle: {
    fontSize: "14px",
    fontWeight: "500",
    color: "#1a1a18",
    marginBottom: "6px",
  },
  dropSub: {
    fontSize: "12px",
    color: "#888780",
  },
  fileName: {
    fontSize: "14px",
    fontWeight: "500",
    color: "#1A56DB",
    marginBottom: "4px",
    wordBreak: "break-all",
  },
  fileSize: {
    fontSize: "12px",
    color: "#888780",
  },
  errorBox: {
    background: "#FCEBEB",
    border: "0.5px solid #f0c0c0",
    borderRadius: "8px",
    padding: "10px 14px",
    fontSize: "13px",
    color: "#A32D2D",
    marginBottom: "14px",
  },
  btnRow: {
    display: "flex",
    gap: "10px",
    justifyContent: "flex-end",
  },
  resetBtn: {
    padding: "9px 16px",
    borderRadius: "8px",
    border: "0.5px solid #d1cfc7",
    background: "#ffffff",
    fontSize: "13px",
    color: "#5a5a54",
    cursor: "pointer",
  },
  summarizeBtn: {
    padding: "9px 20px",
    borderRadius: "8px",
    border: "none",
    background: "#1A56DB",
    fontSize: "13px",
    fontWeight: "500",
    color: "#ffffff",
    cursor: "pointer",
  },
  loadingWrap: {
    marginTop: "20px",
    textAlign: "center",
  },
  loadingText: {
    fontSize: "12px",
    color: "#888780",
    marginBottom: "10px",
  },
  loadingBar: {
    height: "3px",
    background: "#e2e0d8",
    borderRadius: "2px",
    overflow: "hidden",
  },
  loadingFill: {
    height: "100%",
    width: "40%",
    background: "#1A56DB",
    borderRadius: "2px",
    animation: "shimmer 1.5s infinite",
  },
  summarySection: {
    maxWidth: "680px",
    margin: "0 auto",
  },
  summaryHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px",
  },
  summaryTitle: {
    fontSize: "16px",
    fontWeight: "600",
    color: "#1a1a18",
    marginBottom: "3px",
  },
  summaryMeta: {
    fontSize: "12px",
    color: "#888780",
  },
  newBtn: {
    padding: "7px 14px",
    borderRadius: "8px",
    border: "0.5px solid #d1cfc7",
    background: "#ffffff",
    fontSize: "12px",
    color: "#1A56DB",
    cursor: "pointer",
    fontWeight: "500",
  },
  sections: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  sectionCard: {
    background: "#ffffff",
    borderRadius: "10px",
    border: "0.5px solid #e2e0d8",
    padding: "14px 16px",
  },
  sectionTitle: {
    fontSize: "13px",
    fontWeight: "600",
    color: "#1a1a18",
    marginBottom: "8px",
  },
  sectionContent: {
    fontSize: "13px",
    color: "#3a3a38",
    lineHeight: "1.6",
    whiteSpace: "pre-wrap",
  },
};