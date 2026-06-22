// pages/admin/index.js
// Simple admin dashboard — password protected via secret key
// Shows booking stats + full table with status badges

import { useState, useEffect } from "react";

const STATUS_COLORS = {
  PAID: { bg: "#d1fae5", text: "#065f46" },
  PENDING: { bg: "#fef3c7", text: "#92400e" },
  FAILED: { bg: "#fee2e2", text: "#991b1b" },
};

export default function AdminDashboard() {
  const [key, setKey] = useState("");
  const [authed, setAuthed] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  async function fetchBookings(secretKey) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/bookings", {
        headers: { Authorization: `Bearer ${secretKey}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unauthorized");
      setData(json);
      setAuthed(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleLogin(e) {
    e.preventDefault();
    fetchBookings(key);
  }

  const filteredBookings = (data?.bookings || []).filter((b) => {
    const matchesFilter = filter === "ALL" || b["Payment Status"] === filter;
    const matchesSearch =
      !search ||
      b["Guest Name"]?.toLowerCase().includes(search.toLowerCase()) ||
      b["Email"]?.toLowerCase().includes(search.toLowerCase()) ||
      b["Experience"]?.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  if (!authed) {
    return (
      <div style={styles.loginWrap}>
        <div style={styles.loginBox}>
          <h1 style={styles.brand}>🙏 NamasteWedding</h1>
          <p style={styles.subtitle}>Admin Dashboard</p>
          <form onSubmit={handleLogin}>
            <input
              type="password"
              placeholder="Enter admin secret key"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              style={styles.input}
            />
            {error && <p style={styles.error}>{error}</p>}
            <button type="submit" style={styles.btn} disabled={loading}>
              {loading ? "Checking..." : "Login"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const { stats } = data;

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <h1 style={styles.brand}>🙏 NamasteWedding — Admin</h1>
        <button onClick={() => setAuthed(false)} style={styles.logoutBtn}>Logout</button>
      </header>

      {/* Stats Cards */}
      <div style={styles.statsRow}>
        {[
          { label: "Total Bookings", value: stats.total },
          { label: "Confirmed (Paid)", value: stats.paid, color: "#065f46" },
          { label: "Pending Payment", value: stats.pending, color: "#92400e" },
          { label: "Total Revenue", value: `₹${stats.totalRevenue.toLocaleString("en-IN")}`, color: "#b5451b" },
        ].map((s) => (
          <div key={s.label} style={styles.statCard}>
            <div style={{ ...styles.statValue, color: s.color || "#111" }}>{s.value}</div>
            <div style={styles.statLabel}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={styles.toolbar}>
        <input
          placeholder="Search by name, email, or experience..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ ...styles.input, width: "300px", marginBottom: 0 }}
        />
        <div style={styles.filterBtns}>
          {["ALL", "PAID", "PENDING"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                ...styles.filterBtn,
                background: filter === f ? "#b5451b" : "#f3f4f6",
                color: filter === f ? "#fff" : "#333",
              }}
            >
              {f}
            </button>
          ))}
        </div>
        <button
          onClick={() => fetchBookings(key)}
          style={{ ...styles.btn, padding: "8px 16px", marginLeft: "auto" }}
        >
          ↻ Refresh
        </button>
      </div>

      {/* Table */}
      <div style={styles.tableWrap}>
        <table style={styles.table}>
          <thead>
            <tr>
              {["ID", "Date", "Guest", "Email", "Country", "Persons", "Experience", "Wedding Date", "Amount", "Status"].map(
                (h) => (
                  <th key={h} style={styles.th}>{h}</th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {filteredBookings.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ textAlign: "center", padding: "40px", color: "#888" }}>
                  No bookings found
                </td>
              </tr>
            ) : (
              filteredBookings.map((b, i) => {
                const status = b["Payment Status"] || "PENDING";
                const statusStyle = STATUS_COLORS[status] || STATUS_COLORS.PENDING;
                return (
                  <tr key={i} style={{ background: i % 2 === 0 ? "#fff" : "#fafafa" }}>
                    <td style={styles.td}><code style={{ fontSize: 11 }}>{b["ID"]}</code></td>
                    <td style={styles.td}>{new Date(b["Created At"]).toLocaleDateString("en-IN")}</td>
                    <td style={styles.td}><strong>{b["Guest Name"]}</strong></td>
                    <td style={styles.td}>{b["Email"]}</td>
                    <td style={styles.td}>{b["Country"]}</td>
                    <td style={styles.td}>{b["Persons"]}</td>
                    <td style={styles.td}>{b["Experience"]}</td>
                    <td style={styles.td}>{b["Wedding Date"]}</td>
                    <td style={styles.td}>₹{parseInt(b["Amount (INR)"] || 0).toLocaleString("en-IN")}</td>
                    <td style={styles.td}>
                      <span style={{ ...styles.badge, background: statusStyle.bg, color: statusStyle.text }}>
                        {status}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <p style={{ textAlign: "center", color: "#aaa", fontSize: 12, marginTop: 16 }}>
        Showing {filteredBookings.length} of {data.bookings.length} bookings
      </p>
    </div>
  );
}

const styles = {
  page: { fontFamily: "Inter, sans-serif", minHeight: "100vh", background: "#f9f6f2", padding: "24px" },
  loginWrap: { display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", background: "#f9f6f2" },
  loginBox: { background: "#fff", padding: "48px", borderRadius: "12px", boxShadow: "0 4px 24px rgba(0,0,0,0.08)", minWidth: "360px", textAlign: "center" },
  brand: { color: "#b5451b", fontFamily: "Georgia, serif", margin: "0 0 4px" },
  subtitle: { color: "#888", marginBottom: "32px" },
  input: { width: "100%", padding: "10px 14px", borderRadius: "6px", border: "1px solid #ddd", fontSize: "14px", boxSizing: "border-box", marginBottom: "12px" },
  btn: { background: "#b5451b", color: "#fff", border: "none", padding: "10px 24px", borderRadius: "6px", fontSize: "14px", cursor: "pointer", width: "100%" },
  error: { color: "#dc2626", fontSize: "13px", marginBottom: "8px" },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "24px" },
  logoutBtn: { background: "transparent", border: "1px solid #ddd", padding: "8px 16px", borderRadius: "6px", cursor: "pointer", fontSize: "13px" },
  statsRow: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "24px" },
  statCard: { background: "#fff", padding: "20px 24px", borderRadius: "10px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" },
  statValue: { fontSize: "28px", fontWeight: "700", marginBottom: "4px" },
  statLabel: { fontSize: "13px", color: "#888" },
  toolbar: { display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px", flexWrap: "wrap" },
  filterBtns: { display: "flex", gap: "6px" },
  filterBtn: { padding: "8px 14px", borderRadius: "6px", border: "none", cursor: "pointer", fontSize: "13px", fontWeight: "500" },
  tableWrap: { background: "#fff", borderRadius: "10px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)", overflowX: "auto" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: "13px" },
  th: { padding: "12px 16px", textAlign: "left", background: "#fef7f0", color: "#b5451b", fontWeight: "600", borderBottom: "2px solid #f3e8e0", whiteSpace: "nowrap" },
  td: { padding: "12px 16px", borderBottom: "1px solid #f0f0f0", whiteSpace: "nowrap" },
  badge: { padding: "3px 10px", borderRadius: "20px", fontSize: "11px", fontWeight: "600" },
};
