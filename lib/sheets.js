// lib/sheets.js
// Handles all Google Sheets read/write operations
// Uses service account auth — no OAuth flow needed

import { google } from "googleapis";

const SCOPES = ["https://www.googleapis.com/auth/spreadsheets"];

export async function getSheetsClient() {
  const auth = new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    scopes: SCOPES,
  });

  const sheets = google.sheets({ version: "v4", auth });
  return sheets;
}

const SHEET_ID = process.env.GOOGLE_SHEET_ID;

// ─── BOOKINGS TAB ────────────────────────────────────────────────────────────

export const BOOKINGS_RANGE = "Bookings!A:N";
export const BOOKINGS_HEADERS = [
  "ID",
  "Created At",
  "Guest Name",
  "Email",
  "Phone",
  "Country",
  "Persons",
  "Experience",
  "Wedding Date",
  "Special Requests",
  "Razorpay Order ID",
  "Razorpay Payment ID",
  "Payment Status",
  "Amount (INR)",
];

export async function appendBooking(data) {
  const sheets = await getSheetsClient();
  const id = `NW-${Date.now()}`;
  const row = [
    id,
    new Date().toISOString(),
    data.guestName,
    data.email,
    data.phone,
    data.country,
    data.persons,
    data.experience,
    data.weddingDate,
    data.specialRequests || "",
    data.razorpayOrderId || "",
    "",
    "PENDING",
    data.amount || "",
  ];

  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID,
    range: BOOKINGS_RANGE,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [row] },
  });

  return id;
}

export async function updatePaymentStatus(razorpayOrderId, paymentId, status) {
  const sheets = await getSheetsClient();

  // Fetch all rows to find the matching order
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: BOOKINGS_RANGE,
  });

  const rows = res.data.values || [];
  const rowIndex = rows.findIndex((r) => r[10] === razorpayOrderId);
  if (rowIndex === -1) throw new Error("Booking not found for order: " + razorpayOrderId);

  // Update columns L (Payment ID, index 11) and M (Status, index 12)
  const sheetRow = rowIndex + 1; // 1-indexed
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: SHEET_ID,
    requestBody: {
      valueInputOption: "USER_ENTERED",
      data: [
        {
          range: `Bookings!L${sheetRow}:M${sheetRow}`,
          values: [[paymentId, status]],
        },
      ],
    },
  });

  return rows[rowIndex]; // return the original row for email use
}

export async function getAllBookings() {
  const sheets = await getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: BOOKINGS_RANGE,
  });

  const [headers, ...rows] = res.data.values || [[]];
  if (!rows.length) return [];

  return rows.map((row) => {
    const obj = {};
    (headers || BOOKINGS_HEADERS).forEach((h, i) => {
      obj[h] = row[i] || "";
    });
    return obj;
  });
}

// ─── LEADS TAB ───────────────────────────────────────────────────────────────

export const LEADS_RANGE = "Leads!A:F";

export async function appendLead(data) {
  const sheets = await getSheetsClient();
  const row = [
    new Date().toISOString(),
    data.name,
    data.email,
    data.phone || "",
    data.message,
    data.source || "contact-form",
  ];

  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID,
    range: LEADS_RANGE,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [row] },
  });
}
