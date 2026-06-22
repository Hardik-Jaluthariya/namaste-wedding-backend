// pages/api/contact.js
// POST: Saves contact form submission to "Leads" tab in Google Sheets
//       and sends an email alert to admin

import { appendLead } from "../../lib/sheets";
import { sendContactLeadEmail } from "../../lib/email";
import { withMiddleware } from "../../lib/middleware";

async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { name, email, phone, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({ error: "Name, email, and message are required." });
    }

    const lead = { name, email, phone: phone || "", message, source: "contact-form" };

    // Save to Sheets and email admin in parallel
    await Promise.all([appendLead(lead), sendContactLeadEmail(lead)]);

    return res.status(200).json({
      success: true,
      message: "Thanks! We'll get back to you within 24 hours.",
    });
  } catch (err) {
    console.error("[POST /api/contact]", err);
    return res.status(500).json({ error: "Could not send your message. Please try again." });
  }
}

export default withMiddleware(handler, { maxRequests: 5, windowMs: 60_000 });
