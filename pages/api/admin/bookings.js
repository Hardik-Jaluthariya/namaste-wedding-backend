// pages/api/admin/bookings.js
// GET: Returns all bookings from Google Sheets
// Protected by a secret key passed as Bearer token

import { getAllBookings } from "../../../lib/sheets";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // ── Auth check ────────────────────────────────────────────────────────────
  const authHeader = req.headers.authorization || "";
  const token = authHeader.replace("Bearer ", "").trim();

  if (!token || token !== process.env.ADMIN_SECRET_KEY) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const bookings = await getAllBookings();

    // Summary stats
    const stats = {
      total: bookings.length,
      paid: bookings.filter((b) => b["Payment Status"] === "PAID").length,
      pending: bookings.filter((b) => b["Payment Status"] === "PENDING").length,
      totalRevenue: bookings
        .filter((b) => b["Payment Status"] === "PAID")
        .reduce((sum, b) => sum + (parseInt(b["Amount (INR)"]) || 0), 0),
    };

    return res.status(200).json({ success: true, stats, bookings });
  } catch (err) {
    console.error("[GET /api/admin/bookings]", err);
    return res.status(500).json({ error: "Failed to fetch bookings." });
  }
}
