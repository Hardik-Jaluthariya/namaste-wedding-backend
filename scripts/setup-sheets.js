// scripts/setup-sheets.js
// Run once: node scripts/setup-sheets.js
// Creates "Bookings" and "Leads" tabs with correct headers in your Google Sheet
// Safe to re-run — skips tabs that already exist

import { google } from "googleapis";
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

const SHEET_ID = process.env.GOOGLE_SHEET_ID;

const TABS = [
  {
    name: "Bookings",
    headers: [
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
    ],
  },
  {
    name: "Leads",
    headers: ["Created At", "Name", "Email", "Phone", "Message", "Source"],
  },
];

async function main() {
  const auth = new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  const sheets = google.sheets({ version: "v4", auth });

  // Get existing sheet metadata
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID });
  const existingTabs = meta.data.sheets.map((s) => s.properties.title);

  console.log("Existing tabs:", existingTabs);

  for (const tab of TABS) {
    if (existingTabs.includes(tab.name)) {
      console.log(`✓ Tab "${tab.name}" already exists — skipping`);
      continue;
    }

    // Create the tab
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: SHEET_ID,
      requestBody: {
        requests: [{ addSheet: { properties: { title: tab.name } } }],
      },
    });
    console.log(`✓ Created tab: ${tab.name}`);

    // Write headers to row 1
    await sheets.spreadsheets.values.update({
      spreadsheetId: SHEET_ID,
      range: `${tab.name}!A1`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [tab.headers] },
    });
    console.log(`✓ Headers written to ${tab.name}`);
  }

  // Bold + freeze header row for both tabs
  const updatedMeta = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID });
  const formatRequests = [];

  for (const tab of TABS) {
    const sheet = updatedMeta.data.sheets.find((s) => s.properties.title === tab.name);
    if (!sheet) continue;
    const sheetId = sheet.properties.sheetId;

    formatRequests.push(
      // Bold header row
      {
        repeatCell: {
          range: { sheetId, startRowIndex: 0, endRowIndex: 1 },
          cell: { userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.996, green: 0.937, blue: 0.882 } } },
          fields: "userEnteredFormat(textFormat,backgroundColor)",
        },
      },
      // Freeze header row
      {
        updateSheetProperties: {
          properties: { sheetId, gridProperties: { frozenRowCount: 1 } },
          fields: "gridProperties.frozenRowCount",
        },
      }
    );
  }

  if (formatRequests.length) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: SHEET_ID,
      requestBody: { requests: formatRequests },
    });
    console.log("✓ Headers formatted and frozen");
  }

  console.log("\n🎉 Google Sheets setup complete!");
  console.log(`   Sheet URL: https://docs.google.com/spreadsheets/d/${SHEET_ID}`);
}

main().catch((err) => {
  console.error("Setup failed:", err.message);
  process.exit(1);
});
