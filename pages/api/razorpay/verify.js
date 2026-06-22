// pages/api/razorpay/verify.js
// Called by the frontend after Razorpay payment modal closes successfully
// 1. Verifies the HMAC signature to prevent fraud
// 2. Marks the booking as PAID in Google Sheets
// 3. Fires confirmation emails to guest, admin, and host family

import crypto from "crypto";
import { updatePaymentStatus } from "../../../lib/sheets";
import { sendBookingConfirmationEmails } from "../../../lib/email";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: "Missing payment verification fields" });
    }

    // ── Step 1: Verify HMAC signature ────────────────────────────────────────
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      console.warn("[Razorpay] Signature mismatch — possible fraud attempt");
      return res.status(400).json({ error: "Payment verification failed. Invalid signature." });
    }

    // ── Step 2: Update Google Sheet ───────────────────────────────────────────
    const bookingRow = await updatePaymentStatus(
      razorpay_order_id,
      razorpay_payment_id,
      "PAID"
    );

    // bookingRow is the raw array: [ID, CreatedAt, GuestName, Email, Phone, Country, Persons, Experience, WeddingDate, SpecialRequests, OrderId, PaymentId, Status, Amount]
    const booking = {
      id: bookingRow[0],
      guestName: bookingRow[2],
      email: bookingRow[3],
      phone: bookingRow[4],
      country: bookingRow[5],
      persons: bookingRow[6],
      experience: bookingRow[7],
      weddingDate: bookingRow[8],
      specialRequests: bookingRow[9],
      amount: bookingRow[13],
      paymentId: razorpay_payment_id,
    };

    // ── Step 3: Send all three emails ─────────────────────────────────────────
    await sendBookingConfirmationEmails(booking);

    return res.status(200).json({
      success: true,
      bookingId: booking.id,
      message: "Payment verified and booking confirmed.",
    });
  } catch (err) {
    console.error("[POST /api/razorpay/verify]", err);
    return res.status(500).json({ error: "Payment verification failed on server. Contact support." });
  }
}
