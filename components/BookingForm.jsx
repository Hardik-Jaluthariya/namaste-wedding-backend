// components/BookingForm.jsx
// Drop this into your existing Next.js frontend
// Handles the full booking + payment flow

import { useState } from "react";

const EXPERIENCES = [
  { name: "Full Wedding Package", price: 15000 },
  { name: "Baraat + Pheras Only", price: 8000 },
  { name: "Mehndi + Sangeet Night", price: 6000 },
  { name: "Haldi Ceremony", price: 4000 },
  { name: "Bidaai Experience", price: 3500 },
];

export default function BookingForm({ onSuccess }) {
  const [form, setForm] = useState({
    guestName: "",
    email: "",
    phone: "",
    country: "",
    persons: 1,
    experience: EXPERIENCES[0].name,
    weddingDate: "",
    specialRequests: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedExp = EXPERIENCES.find((e) => e.name === form.experience);
  const total = selectedExp ? selectedExp.price * form.persons : 0;

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleBook() {
    setLoading(true);
    setError("");

    try {
      // Step 1: Create booking + Razorpay order
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Step 2: Open Razorpay checkout
      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: "NamasteWedding",
        description: form.experience,
        order_id: data.razorpayOrderId,
        prefill: { name: form.guestName, email: form.email, contact: form.phone },
        theme: { color: "#b5451b" },
        handler: async function (response) {
          // Step 3: Verify payment on backend
          const verifyRes = await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) throw new Error(verifyData.error);
          onSuccess?.({ bookingId: verifyData.bookingId, ...form });
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
            setError("Payment cancelled. Your booking is saved — you can try again.");
          },
        },
      };

      // Load Razorpay script if not already loaded
      if (!window.Razorpay) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = resolve;
          script.onerror = reject;
          document.body.appendChild(script);
        });
      }

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div style={styles.card}>
      <h2 style={styles.title}>Book Your Experience</h2>

      <div style={styles.grid}>
        <Field label="Full Name *">
          <input name="guestName" value={form.guestName} onChange={handleChange} style={styles.input} placeholder="Sarah Johnson" />
        </Field>
        <Field label="Email *">
          <input name="email" type="email" value={form.email} onChange={handleChange} style={styles.input} placeholder="sarah@example.com" />
        </Field>
        <Field label="Phone / WhatsApp *">
          <input name="phone" value={form.phone} onChange={handleChange} style={styles.input} placeholder="+1 234 567 8900" />
        </Field>
        <Field label="Country *">
          <input name="country" value={form.country} onChange={handleChange} style={styles.input} placeholder="United States" />
        </Field>
      </div>

      <Field label="Experience *">
        <select name="experience" value={form.experience} onChange={handleChange} style={styles.input}>
          {EXPERIENCES.map((e) => (
            <option key={e.name} value={e.name}>
              {e.name} — ₹{e.price.toLocaleString("en-IN")} per person
            </option>
          ))}
        </select>
      </Field>

      <div style={styles.grid}>
        <Field label="Number of Guests *">
          <input name="persons" type="number" min={1} max={10} value={form.persons} onChange={handleChange} style={styles.input} />
        </Field>
        <Field label="Preferred Wedding Date *">
          <input name="weddingDate" type="date" value={form.weddingDate} onChange={handleChange} style={styles.input} />
        </Field>
      </div>

      <Field label="Special Requests">
        <textarea name="specialRequests" value={form.specialRequests} onChange={handleChange} style={{ ...styles.input, height: "80px", resize: "vertical" }} placeholder="Dietary requirements, accessibility needs, etc." />
      </Field>

      {/* Price Summary */}
      <div style={styles.summary}>
        <span>Total: {form.persons} × ₹{selectedExp?.price?.toLocaleString("en-IN")}</span>
        <strong style={{ color: "#b5451b", fontSize: "20px" }}>₹{total.toLocaleString("en-IN")}</strong>
      </div>

      {error && <p style={styles.error}>{error}</p>}

      <button onClick={handleBook} disabled={loading} style={styles.btn}>
        {loading ? "Processing..." : `Pay ₹${total.toLocaleString("en-IN")} & Confirm`}
      </button>
      <p style={styles.note}>🔒 Secure payment via Razorpay. UPI, Cards, Net Banking accepted.</p>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: "16px" }}>
      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#555", marginBottom: "6px" }}>{label}</label>
      {children}
    </div>
  );
}

const styles = {
  card: { background: "#fff", padding: "32px", borderRadius: "12px", boxShadow: "0 4px 24px rgba(0,0,0,0.08)", maxWidth: "600px", margin: "0 auto", fontFamily: "Inter, sans-serif" },
  title: { color: "#b5451b", fontFamily: "Georgia, serif", marginTop: 0, marginBottom: "24px" },
  grid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" },
  input: { width: "100%", padding: "10px 14px", borderRadius: "6px", border: "1px solid #ddd", fontSize: "14px", boxSizing: "border-box", outline: "none" },
  summary: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px", background: "#fef7f0", borderRadius: "8px", marginBottom: "16px", marginTop: "8px" },
  btn: { width: "100%", background: "#b5451b", color: "#fff", border: "none", padding: "14px", borderRadius: "8px", fontSize: "15px", fontWeight: "600", cursor: "pointer" },
  error: { color: "#dc2626", fontSize: "13px", marginBottom: "12px" },
  note: { textAlign: "center", fontSize: "12px", color: "#888", marginTop: "12px" },
};
