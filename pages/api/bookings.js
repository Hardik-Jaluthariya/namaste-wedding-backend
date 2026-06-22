// pages/api/bookings.js
// POST: Creates a booking entry in Google Sheets (status=PENDING)
//       and returns a Razorpay order_id for frontend checkout

import Razorpay from "razorpay";
import { appendBooking } from "../../lib/sheets";
import { withMiddleware } from "../../lib/middleware";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// Experience pricing in INR per person
const EXPERIENCE_PRICES = {
  "Full Wedding Package": 15000,
  "Baraat + Pheras Only": 8000,
  "Mehndi + Sangeet Night": 6000,
  "Haldi Ceremony": 4000,
  "Bidaai Experience": 3500,
};

async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { guestName, email, phone, country, persons, experience, weddingDate, specialRequests } =
      req.body;

    // Validate required fields
    const required = { guestName, email, phone, country, persons, experience, weddingDate };
    for (const [field, value] of Object.entries(required)) {
      if (!value) return res.status(400).json({ error: `Missing required field: ${field}` });
    }

    // Calculate amount
    const pricePerPerson = EXPERIENCE_PRICES[experience] || 10000;
    const amount = pricePerPerson * parseInt(persons); // in INR
    const amountPaise = amount * 100; // Razorpay uses paise

    // Create Razorpay order first
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: `nw_${Date.now()}`,
      notes: {
        guestName,
        email,
        experience,
        weddingDate,
      },
    });

    // Append booking to Google Sheets
    const bookingId = await appendBooking({
      guestName,
      email,
      phone,
      country,
      persons,
      experience,
      weddingDate,
      specialRequests,
      razorpayOrderId: order.id,
      amount,
    });

    return res.status(200).json({
      success: true,
      bookingId,
      razorpayOrderId: order.id,
      amount: amountPaise,
      currency: "INR",
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error("[POST /api/bookings]", err);
    return res.status(500).json({ error: "Failed to create booking. Please try again." });
  }
}

export default withMiddleware(handler, { maxRequests: 5, windowMs: 60_000 });
