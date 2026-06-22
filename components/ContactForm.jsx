// components/ContactForm.jsx
// Drop-in contact form for the NamasteWedding frontend
// POSTs to /api/contact and shows inline success/error state

import { useState } from "react";

export default function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [serverMsg, setServerMsg] = useState("");

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit() {
    if (!form.name || !form.email || !form.message) {
      setServerMsg("Please fill in Name, Email, and Message.");
      setStatus("error");
      return;
    }

    setStatus("loading");
    setServerMsg("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Something went wrong.");

      setStatus("success");
      setServerMsg(data.message);
      setForm({ name: "", email: "", phone: "", message: "" });
    } catch (err) {
      setStatus("error");
      setServerMsg(err.message);
    }
  }

  if (status === "success") {
    return (
      <div style={styles.successBox}>
        <div style={styles.successIcon}>🙏</div>
        <h3 style={styles.successTitle}>Message Received!</h3>
        <p style={styles.successMsg}>{serverMsg}</p>
        <button onClick={() => setStatus("idle")} style={styles.resetBtn}>
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <div style={styles.card}>
      <h2 style={styles.title}>Get in Touch</h2>
      <p style={styles.subtitle}>Have questions? We'll respond within 24 hours.</p>

      <Field label="Your Name *">
        <input
          name="name"
          value={form.name}
          onChange={handleChange}
          style={styles.input}
          placeholder="Sarah Johnson"
        />
      </Field>

      <div style={styles.grid}>
        <Field label="Email *">
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            style={styles.input}
            placeholder="sarah@example.com"
          />
        </Field>
        <Field label="Phone / WhatsApp">
          <input
            name="phone"
            value={form.phone}
            onChange={handleChange}
            style={styles.input}
            placeholder="+1 234 567 8900"
          />
        </Field>
      </div>

      <Field label="Message *">
        <textarea
          name="message"
          value={form.message}
          onChange={handleChange}
          style={{ ...styles.input, height: "120px", resize: "vertical" }}
          placeholder="Tell us what you're looking for — dates, group size, experience type..."
        />
      </Field>

      {status === "error" && <p style={styles.error}>{serverMsg}</p>}

      <button onClick={handleSubmit} disabled={status === "loading"} style={styles.btn}>
        {status === "loading" ? "Sending..." : "Send Message"}
      </button>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: "16px" }}>
      <label
        style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#555", marginBottom: "6px" }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

const styles = {
  card: {
    background: "#fff",
    padding: "32px",
    borderRadius: "12px",
    boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
    maxWidth: "560px",
    margin: "0 auto",
    fontFamily: "Inter, sans-serif",
  },
  title: { color: "#b5451b", fontFamily: "Georgia, serif", marginTop: 0, marginBottom: "6px" },
  subtitle: { color: "#888", fontSize: "14px", marginBottom: "24px", marginTop: 0 },
  grid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" },
  input: {
    width: "100%",
    padding: "10px 14px",
    borderRadius: "6px",
    border: "1px solid #ddd",
    fontSize: "14px",
    boxSizing: "border-box",
    outline: "none",
    fontFamily: "inherit",
  },
  btn: {
    width: "100%",
    background: "#b5451b",
    color: "#fff",
    border: "none",
    padding: "12px",
    borderRadius: "8px",
    fontSize: "15px",
    fontWeight: "600",
    cursor: "pointer",
  },
  error: { color: "#dc2626", fontSize: "13px", marginBottom: "12px" },
  successBox: {
    background: "#fff",
    padding: "48px 32px",
    borderRadius: "12px",
    boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
    maxWidth: "560px",
    margin: "0 auto",
    textAlign: "center",
    fontFamily: "Inter, sans-serif",
  },
  successIcon: { fontSize: "48px", marginBottom: "16px" },
  successTitle: { color: "#b5451b", fontFamily: "Georgia, serif", margin: "0 0 8px" },
  successMsg: { color: "#555", lineHeight: 1.6, marginBottom: "24px" },
  resetBtn: {
    background: "transparent",
    border: "1px solid #b5451b",
    color: "#b5451b",
    padding: "10px 24px",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "14px",
  },
};
