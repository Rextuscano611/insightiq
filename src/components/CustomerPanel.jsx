export default function CustomerPanel({ customer }) {
    if (!customer) {
      return (
        <div style={styles.empty}>
          <div style={styles.emptyIcon}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#b4b2a9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </div>
          <p style={styles.emptyTitle}>No customer loaded</p>
          <p style={styles.emptyText}>Enter a customer email above and click Search to begin</p>
        </div>
      );
    }
  
    const initials = customer.name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  
    const isPaid = customer.premium_status === "Paid";
  
    return (
      <div style={styles.panel}>
  
        {/* Profile header */}
        <div style={styles.profileHeader}>
          <div style={styles.avatar}>{initials}</div>
          <div>
            <div style={styles.customerName}>{customer.name}</div>
            <div style={styles.customerId}>{customer.customer_id}</div>
            <div style={styles.customerMeta}>Age {customer.age} · {customer.city}</div>
          </div>
        </div>
  
        {/* Premium status badge */}
        <div style={styles.badgeRow}>
          <span style={isPaid ? styles.badgeGreen : styles.badgeRed}>
            {isPaid ? "✓ Premium paid" : "⚠ Premium overdue"}
          </span>
          <span style={styles.badgeBlue}>
            {customer.policies.length} {customer.policies.length === 1 ? "policy" : "policies"}
          </span>
        </div>
  
        <div style={styles.divider} />
  
        {/* Last payment */}
        <div style={styles.section}>
          <div style={styles.sectionTitle}>Last payment</div>
          <div style={styles.infoValue}>{customer.last_payment}</div>
        </div>
  
        <div style={styles.divider} />
  
        {/* Policies */}
        <div style={styles.section}>
          <div style={styles.sectionTitle}>Policies</div>
          {customer.policies.map((policy) => (
            <div key={policy.policy_id} style={styles.card}>
              <div style={styles.cardTitle}>{policy.name}</div>
              <div style={styles.cardType}>{policy.type}</div>
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>Sum assured</span>
                <span style={styles.infoVal}>{policy.sum_assured}</span>
              </div>
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>Premium</span>
                <span style={styles.infoVal}>{policy.premium_amount}</span>
              </div>
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>Next due</span>
                <span style={styles.infoVal}>{policy.next_premium_due}</span>
              </div>
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>Status</span>
                <span style={policy.status === "Active" ? styles.activeText : styles.infoVal}>
                  {policy.status}
                </span>
              </div>
            </div>
          ))}
        </div>
  
        {/* Investments */}
        {customer.investments && customer.investments.length > 0 && (
          <>
            <div style={styles.divider} />
            <div style={styles.section}>
              <div style={styles.sectionTitle}>Investments</div>
              {customer.investments.map((inv) => (
                <div key={inv.plan_id} style={styles.card}>
                  <div style={styles.cardTitle}>{inv.name}</div>
                  <div style={styles.cardType}>{inv.type}</div>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Invested</span>
                    <span style={styles.infoVal}>{inv.invested_amount}</span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Current value</span>
                    <span style={styles.infoVal}>{inv.current_value}</span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Maturity</span>
                    <span style={styles.infoVal}>{inv.maturity_date}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
  
        {/* Contact */}
        <div style={styles.divider} />
        <div style={styles.section}>
          <div style={styles.sectionTitle}>Contact</div>
          <div style={styles.infoRow}>
            <span style={styles.infoLabel}>Phone</span>
            <span style={styles.infoVal}>{customer.phone}</span>
          </div>
          <div style={styles.infoRow}>
            <span style={styles.infoLabel}>Email</span>
            <span style={styles.infoVal}>{customer.email}</span>
          </div>
          <div style={styles.infoRow}>
            <span style={styles.infoLabel}>Member since</span>
            <span style={styles.infoVal}>{customer.joined}</span>
          </div>
        </div>
  
      </div>
    );
  }
  
  const styles = {
    empty: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      height: "100%",
      padding: "40px 20px",
      textAlign: "center",
    },
    emptyIcon: {
      marginBottom: "12px",
      opacity: 0.5,
    },
    emptyTitle: {
      fontSize: "14px",
      fontWeight: "500",
      color: "#5a5a54",
      marginBottom: "6px",
    },
    emptyText: {
      fontSize: "12px",
      color: "#aaa9a0",
      lineHeight: "1.6",
    },
    panel: {
      padding: "16px",
      overflowY: "auto",
      height: "100%",
    },
    profileHeader: {
      display: "flex",
      alignItems: "center",
      gap: "12px",
      marginBottom: "12px",
    },
    avatar: {
      width: "44px",
      height: "44px",
      borderRadius: "50%",
      background: "#EEEDFE",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: "15px",
      fontWeight: "600",
      color: "#534AB7",
      flexShrink: 0,
    },
    customerName: {
      fontSize: "15px",
      fontWeight: "600",
      color: "#1a1a18",
    },
    customerId: {
      fontSize: "11px",
      color: "#888780",
      marginTop: "1px",
    },
    customerMeta: {
      fontSize: "11px",
      color: "#aaa9a0",
      marginTop: "1px",
    },
    badgeRow: {
      display: "flex",
      gap: "6px",
      flexWrap: "wrap",
      marginBottom: "12px",
    },
    badgeGreen: {
      background: "#EAF3DE",
      color: "#3B6D11",
      padding: "3px 10px",
      borderRadius: "20px",
      fontSize: "11px",
      fontWeight: "500",
    },
    badgeRed: {
      background: "#FCEBEB",
      color: "#A32D2D",
      padding: "3px 10px",
      borderRadius: "20px",
      fontSize: "11px",
      fontWeight: "500",
    },
    badgeBlue: {
      background: "#E6F1FB",
      color: "#185FA5",
      padding: "3px 10px",
      borderRadius: "20px",
      fontSize: "11px",
      fontWeight: "500",
    },
    divider: {
      borderTop: "0.5px solid #e2e0d8",
      margin: "12px 0",
    },
    section: {
      marginBottom: "4px",
    },
    sectionTitle: {
      fontSize: "11px",
      fontWeight: "600",
      color: "#888780",
      textTransform: "uppercase",
      letterSpacing: "0.5px",
      marginBottom: "8px",
    },
    card: {
      background: "#faf9f6",
      borderRadius: "10px",
      border: "0.5px solid #e2e0d8",
      padding: "12px",
      marginBottom: "8px",
    },
    cardTitle: {
      fontSize: "13px",
      fontWeight: "600",
      color: "#1a1a18",
      marginBottom: "2px",
    },
    cardType: {
      fontSize: "11px",
      color: "#888780",
      marginBottom: "8px",
    },
    infoRow: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: "4px",
    },
    infoLabel: {
      fontSize: "12px",
      color: "#888780",
    },
    infoVal: {
      fontSize: "12px",
      color: "#1a1a18",
      fontWeight: "500",
    },
    infoValue: {
      fontSize: "12px",
      color: "#1a1a18",
      fontWeight: "500",
      marginTop: "2px",
    },
    activeText: {
      fontSize: "12px",
      color: "#3B6D11",
      fontWeight: "500",
    },
  };