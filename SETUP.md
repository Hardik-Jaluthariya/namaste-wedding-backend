# NamasteWedding — Backend Setup Guide

## What's been built

| File | Purpose |
|---|---|
| `pages/api/bookings.js` | Creates booking + Razorpay order |
| `pages/api/razorpay/verify.js` | Verifies payment, marks PAID, sends 3 emails |
| `pages/api/contact.js` | Saves contact form lead, alerts admin |
| `pages/api/admin/bookings.js` | Protected endpoint returning all bookings + stats |
| `pages/admin/index.js` | Admin dashboard UI (password protected) |
| `components/BookingForm.jsx` | Drop-in booking + payment form for frontend |
| `components/ContactForm.jsx` | Drop-in contact form for frontend |
| `lib/sheets.js` | All Google Sheets read/write logic |
| `lib/email.js` | Nodemailer email templates (guest/admin/host) |
| `lib/middleware.js` | Rate limiting + CORS for all API routes |
| `scripts/setup-sheets.js` | One-time script to create Sheet tabs + headers |

---

## Step 1 — Install dependencies

```bash
npm install
```

---

## Step 2 — Google Sheets + Service Account

### 2a. Create a Google Sheet
1. Go to [sheets.google.com](https://sheets.google.com) → New spreadsheet
2. Name it `NamasteWedding Data`
3. Copy the Sheet ID from the URL:
   `https://docs.google.com/spreadsheets/d/`**`THIS_PART`**`/edit`

### 2b. Create a Service Account
1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project (or use existing)
3. Enable **Google Sheets API** under APIs & Services
4. Go to **Credentials → Create Credentials → Service Account**
5. Name it `namaste-wedding-sheets`, click Create
6. On the Service Account page → **Keys → Add Key → JSON**
7. Download the JSON file

### 2c. Share the Sheet with the service account
1. Open your Google Sheet
2. Click Share → paste the service account email (looks like `xxx@project.iam.gserviceaccount.com`)
3. Give it **Editor** access

---

## Step 3 — Razorpay

1. Sign up at [razorpay.com](https://razorpay.com)
2. Go to **Settings → API Keys → Generate Key**
3. Copy the `Key ID` and `Key Secret`
4. To accept international cards, complete KYC and enable international payments in the dashboard

---

## Step 4 — Gmail App Password (for emails)

1. Go to your Google Account → **Security**
2. Enable **2-Step Verification** (required)
3. Search for **App Passwords**
4. Generate a password for "Mail" → "Other (NamasteWedding)"
5. Copy the 16-character password

> ⚠️ This is different from your Gmail login password. Never use your real password here.

---

## Step 5 — Environment Variables

Copy `.env.local.example` to `.env.local` and fill in all values:

```bash
cp .env.local.example .env.local
```

Fill in:
- `GOOGLE_SHEET_ID` — from Step 2a
- `GOOGLE_SERVICE_ACCOUNT_EMAIL` — from the downloaded JSON (`client_email`)
- `GOOGLE_PRIVATE_KEY` — from the downloaded JSON (`private_key`) — keep the `\n` characters
- `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` — from Step 3
- `NEXT_PUBLIC_RAZORPAY_KEY_ID` — same as `RAZORPAY_KEY_ID`
- `GMAIL_USER` — your Gmail address
- `GMAIL_APP_PASSWORD` — from Step 4
- `ADMIN_EMAIL` — where booking alerts go (can be same as Gmail)
- `HOST_EMAIL` — host family's email
- `ADMIN_SECRET_KEY` — make up a strong random string (e.g. `openssl rand -hex 32`)
- `NEXT_PUBLIC_APP_URL` — your live domain

---

## Step 6 — Initialize Google Sheets

Run the setup script once to create the `Bookings` and `Leads` tabs with proper headers:

```bash
npm run setup-sheets
```

You should see:
```
✓ Created tab: Bookings
✓ Headers written to Bookings
✓ Created tab: Leads
✓ Headers written to Leads
✓ Headers formatted and frozen
🎉 Google Sheets setup complete!
```

---

## Step 7 — Add components to your frontend

### Booking form
```jsx
import BookingForm from "@/components/BookingForm";

export default function BookingPage() {
  return (
    <BookingForm
      onSuccess={({ bookingId }) => {
        // redirect or show confirmation
        console.log("Booked!", bookingId);
      }}
    />
  );
}
```

### Contact form
```jsx
import ContactForm from "@/components/ContactForm";

export default function ContactPage() {
  return <ContactForm />;
}
```

---

## Step 8 — Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)
Admin dashboard: [http://localhost:3000/admin](http://localhost:3000/admin)

---

## Step 9 — Deploy to Vercel (recommended)

```bash
npm i -g vercel
vercel
```

Then in the Vercel dashboard:
- Go to **Settings → Environment Variables**
- Add every variable from `.env.local` (one by one, or paste all)
- Re-deploy

> For `GOOGLE_PRIVATE_KEY`: paste the raw value including the `-----BEGIN...-----` lines. Vercel handles the newlines correctly.

---

## API Reference

### POST `/api/bookings`
Creates a booking and returns a Razorpay order.

**Body:**
```json
{
  "guestName": "Sarah Johnson",
  "email": "sarah@example.com",
  "phone": "+1 234 567 8900",
  "country": "United States",
  "persons": 2,
  "experience": "Full Wedding Package",
  "weddingDate": "2025-03-15",
  "specialRequests": "Vegetarian meals please"
}
```

**Response:**
```json
{
  "success": true,
  "bookingId": "NW-1710000000000",
  "razorpayOrderId": "order_xxx",
  "amount": 3000000,
  "currency": "INR",
  "keyId": "rzp_live_xxx"
}
```

---

### POST `/api/razorpay/verify`
Called after Razorpay payment completes. Verifies signature, marks booking PAID, sends emails.

**Body:** (passed directly from Razorpay handler callback)
```json
{
  "razorpay_order_id": "order_xxx",
  "razorpay_payment_id": "pay_xxx",
  "razorpay_signature": "abc123..."
}
```

---

### POST `/api/contact`
Saves contact lead and alerts admin.

**Body:**
```json
{
  "name": "Sarah Johnson",
  "email": "sarah@example.com",
  "phone": "+1 234 567 8900",
  "message": "I'm interested in attending a wedding in March..."
}
```

---

### GET `/api/admin/bookings`
Returns all bookings and summary stats.

**Header:** `Authorization: Bearer YOUR_ADMIN_SECRET_KEY`

---

## Experience Pricing (editable in `pages/api/bookings.js`)

| Experience | Price per Person |
|---|---|
| Full Wedding Package | ₹15,000 |
| Baraat + Pheras Only | ₹8,000 |
| Mehndi + Sangeet Night | ₹6,000 |
| Haldi Ceremony | ₹4,000 |
| Bidaai Experience | ₹3,500 |

---

## Troubleshooting

**"The caller does not have permission" (Sheets)**
→ Make sure the service account email has Editor access to the Sheet.

**"Invalid signature" on payment verify**
→ Double-check `RAZORPAY_KEY_SECRET` in `.env.local`. Must match the secret for the Key ID used in checkout.

**Emails not sending**
→ Ensure 2FA is enabled on Gmail and `GMAIL_APP_PASSWORD` is the App Password (not your login password).

**Admin dashboard shows Unauthorized**
→ The key you're entering must exactly match `ADMIN_SECRET_KEY` in `.env.local`.
