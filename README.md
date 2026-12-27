# Bill Splitter for flatmates

A calm, mobile-first web app for 3–4 flatmates sharing a flat in India to track groceries, electricity, Wi-Fi, rent, laundry, cleaning, and food orders with exact paise math and minimal UPI settlements.

## Deploy on Vercel

This is a zero-build static web app (`index.html`, `styles.css`, `js/`).

1. Import this repository in [Vercel](https://vercel.com/new).
2. Keep **Framework Preset** as **Other** and **Build Command** empty.
3. Click **Deploy**.

## Features Included (v1)

- **Start / Invite:** Create a flat, share an invite link (`#invite=CODE`), pick your name (no passwords).
- **Home:** Clear **You owe** / **You get** summary, simplified who-pays-whom transfers, floating **+ Add expense** button.
- **Add / Edit expense:** Amount in ₹ (stored as whole paise), description, 8 categories (`Rent`, `Electricity`, `Grocery`, `Food order`, `Wi-Fi`, `Laundry`, `Cleaning`, `Misc`), date, payer, participants, **Equal** (leftover paise shared 1 at a time) or **Custom amounts** (exact-sum validation).
- **Scan receipt:** Never stores photos. Supports editable review, history-based item suggestions (defaults to everyone with no history), proportional tax/fee & discount splitting, mismatch diff warnings, paste-text parser, and sample Indian receipts.
- **Settle up:** **Mark as Paid**, receiver **Not received** (restores balances), and editable **Remind on WhatsApp** messages.
- **History:** Combined expenses & payments newest first, month filter, edit & delete expenses.

## Storage & Live AI Setup

- By default, data is saved locally per browser (`localStorage` with in-memory fallback).
- For shared multi-device sync, run [`backend/schema.sql`](backend/schema.sql) in Supabase / Lovable Cloud and swap the helpers in [`js/store.js`](js/store.js).
- For live receipt photo scanning, deploy [`backend/scan-receipt.edge.ts`](backend/scan-receipt.edge.ts) and set `window.RECEIPT_AI_ENDPOINT` before `js/receipt-ai.js` loads in `index.html`.
