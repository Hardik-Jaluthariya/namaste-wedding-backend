// lib/email.js
// Sends transactional emails via Gmail SMTP using Nodemailer
// Three email types: guest confirmation, admin alert, host notification

import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD, // Gmail App Password, not your login password
  },
});

// ─── TEMPLATES ───────────────────────────────────────────────────────────────

function guestConfirmationHtml(booking) {
  return `
    <div style="font-family: Georgia, serif; max-width: 600px; margin: auto; background: #fffaf5; padding: 40px; border-radius: 8px;">
      <div style="text-align:center; margin-bottom: 32px;">
        <h1 style="color: #b5451b; font-size: 28px; margin: 0;">🙏 Namaste, ${booking.guestName}!</h1>
        <p style="color: #666; font-size: 14px; margin-top: 8px;">Your booking is confirmed</p>
      </div>

      <p style="color: #333; line-height: 1.7;">
        We're thrilled to have you join us for an authentic Indian wedding experience. 
        Your spot has been reserved and the host family has been notified.
      </p>

      <div style="background: #fff; border-left: 4px solid #b5451b; padding: 20px; border-radius: 4px; margin: 24px 0;">
        <h3 style="margin-top: 0; color: #b5451b;">Booking Summary</h3>
        <table style="width:100%; border-collapse: collapse; font-size: 14px; color: #444;">
          <tr><td style="padding: 6px 0; font-weight: bold;">Booking ID</td><td>${booking.id}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Experience</td><td>${booking.experience}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Wedding Date</td><td>${booking.weddingDate}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Guests</td><td>${booking.persons} person(s)</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Amount Paid</td><td>₹${booking.amount}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Payment ID</td><td>${booking.paymentId}</td></tr>
        </table>
      </div>

      <h3 style="color: #b5451b;">What Happens Next?</h3>
      <ol style="color: #444; line-height: 1.9;">
        <li>Our team will contact you within 24 hours with detailed itinerary</li>
        <li>You'll receive the host family's contact details 72 hours before the wedding</li>
        <li>We'll guide you on traditional attire, customs, and what to expect</li>
      </ol>

      <p style="color: #444; line-height: 1.7;">
        For any questions, reply to this email or WhatsApp us at <strong>+91 88241 63691</strong>
      </p>

      <div style="text-align:center; margin-top: 40px; color: #999; font-size: 12px;">
        <p>Padharo Mare Desh 🌸 — NamasteWedding.com</p>
      </div>
    </div>
  `;
}

function adminAlertHtml(booking) {
  return `
    <div style="font-family: monospace; max-width: 600px; margin: auto; padding: 32px; background: #f9f9f9;">
      <h2 style="color: #b5451b;">🎉 New Booking — Action Required</h2>
      <table style="width:100%; font-size: 14px; border-collapse: collapse;">
        ${Object.entries(booking).map(([k, v]) => `
          <tr style="border-bottom: 1px solid #eee;">
            <td style="padding: 8px; font-weight: bold; width: 40%;">${k}</td>
            <td style="padding: 8px;">${v}</td>
          </tr>
        `).join("")}
      </table>
      <p style="margin-top: 20px; color: #555;">
        Log into the <a href="${process.env.NEXT_PUBLIC_APP_URL}/admin">admin dashboard</a> to view and manage this booking.
      </p>
    </div>
  `;
}

function hostFamilyHtml(booking) {
  return `
    <div style="font-family: Georgia, serif; max-width: 600px; margin: auto; padding: 32px; background: #fffaf5;">
      <h2 style="color: #b5451b;">🙏 A New Guest is Joining Your Wedding!</h2>
      <p>A traveler from <strong>${booking.country}</strong> has booked to attend your wedding celebration.</p>
      
      <div style="background: #fff; border-left: 4px solid #b5451b; padding: 20px; border-radius: 4px; margin: 24px 0;">
        <h3 style="margin-top:0; color: #b5451b;">Guest Details</h3>
        <p><strong>Name:</strong> ${booking.guestName}</p>
        <p><strong>Country:</strong> ${booking.country}</p>
        <p><strong>Group Size:</strong> ${booking.persons} person(s)</p>
        <p><strong>Experience Requested:</strong> ${booking.experience}</p>
        <p><strong>Special Requests:</strong> ${booking.specialRequests || "None"}</p>
      </div>

      <p>Our team at NamasteWedding will be in touch shortly to coordinate the arrival details. 
      Please feel free to reach out to us at <strong>+91 88241 63691</strong> with any questions.</p>

      <p style="color: #999; font-size: 12px; margin-top: 32px;">— NamasteWedding Team 🌸</p>
    </div>
  `;
}

// ─── SEND FUNCTIONS ──────────────────────────────────────────────────────────

export async function sendBookingConfirmationEmails(booking) {
  const emails = [
    // 1. Guest confirmation
    {
      from: `NamasteWedding <${process.env.GMAIL_USER}>`,
      to: booking.email,
      subject: `🙏 Booking Confirmed — ${booking.experience} | ${booking.id}`,
      html: guestConfirmationHtml(booking),
    },
    // 2. Admin alert
    {
      from: `NamasteWedding <${process.env.GMAIL_USER}>`,
      to: process.env.ADMIN_EMAIL,
      subject: `[NEW BOOKING] ${booking.guestName} — ${booking.experience} — ₹${booking.amount}`,
      html: adminAlertHtml(booking),
    },
    // 3. Host family notification
    {
      from: `NamasteWedding <${process.env.GMAIL_USER}>`,
      to: process.env.HOST_EMAIL,
      subject: `New Guest Joining — ${booking.experience} on ${booking.weddingDate}`,
      html: hostFamilyHtml(booking),
    },
  ];

  await Promise.all(emails.map((mail) => transporter.sendMail(mail)));
}

export async function sendContactLeadEmail(lead) {
  await transporter.sendMail({
    from: `NamasteWedding <${process.env.GMAIL_USER}>`,
    to: process.env.ADMIN_EMAIL,
    subject: `[NEW LEAD] ${lead.name} from Contact Form`,
    html: `
      <div style="font-family: monospace; padding: 24px;">
        <h3>New Contact Form Submission</h3>
        <p><strong>Name:</strong> ${lead.name}</p>
        <p><strong>Email:</strong> ${lead.email}</p>
        <p><strong>Phone:</strong> ${lead.phone || "Not provided"}</p>
        <p><strong>Message:</strong></p>
        <blockquote style="border-left: 3px solid #b5451b; padding-left: 12px; color: #444;">${lead.message}</blockquote>
      </div>
    `,
  });
}
