# SyedFreight 🚚

**Freight dispatch platform for Pakistani merchants** — book pickups from your warehouse, deliver to your consignees, track every shipment on a live map across Pakistan.

Built with Node.js + Express + MySQL + Bootstrap 5 + Leaflet.

---

## What it does

SyedFreight is a freight & logistics SaaS where:

| Role | Who they are | What they do |
|---|---|---|
| **Merchant** | Online sellers, wholesalers, B2B businesses | Book shipments, pay freight charges, manage consignees |
| **Consignee** | The merchant's end-buyer | Receives the package — no account needed, can track publicly |
| **Admin** | SyedFreight ops staff | Advance shipment status, log checkpoints, run the dispatch network |

The merchant pays SyedFreight to move their inventory. The consignee paid the merchant separately for the product itself.

---

## Features

- 🇵🇰 **Pakistan-localized** — geocoding restricted to PK, map centered on Pakistan, PKR pricing
- 🗺️ **Live map tracking** with OpenStreetMap + Leaflet (no Google Maps API key needed)
- 💰 **Transparent PKR pricing** — Rs. 250 base + Rs. 35/km + Rs. 25/kg, calculated upfront
- 🔍 **Address search with autocomplete** (Nominatim, PK-only results)
- 🔐 **JWT auth in httpOnly cookies**, bcrypt password hashing
- 📦 **Consignee records** baked into the data model (name, phone, email per shipment)
- 🛣️ **Journey timeline** — every status change is timestamped and signed by the admin who made it
- 💳 **Razorpay-compatible payment flow** with a built-in mock mode for demos
- 📧 **Email notifications** on status changes (nodemailer)
- 📄 **PDF freight invoices** — billed to the merchant, ship-to the consignee (pdfkit)
- 🎛️ **Admin console** for advancing status, adding checkpoints, filtering by status

---

## Stack

- **Backend**: Node.js, Express 4, MySQL 8 (via mysql2)
- **Auth**: jsonwebtoken + bcryptjs + cookie-parser
- **Frontend**: Bootstrap 5, Font Awesome 6, Leaflet 1.9, vanilla JS (SPA, no framework)
- **Payments**: Razorpay SDK (with mock mode for offline demos)
- **PDF**: pdfkit
- **Email**: nodemailer

---

## Project layout

```
config/
  db.js              # mysql2 pool + query/tx helpers
src/
  server.js          # entry point — mounts routes, serves static
  middleware/        # auth, error handler
  routes/            # auth, shipments, admin, invoice
  services/          # invoice, email, payment
  utils/             # hash, jwt, geo (haversine), pricing
public/
  index.html         # thin SPA shell
  css/style.css      # design system
  js/
    api.js, app.js, ui.js, maps.js
    views/           # landing, auth, dashboard, newShipment, quote,
                     # shipmentDetail, track, admin
```

---

## Run locally

You'll need **MySQL 8+** and **Node 18+**.

```bash
# 1. Install deps
npm install

# 2. Set env vars (or use a .env file)
export DB_HOST=localhost
export DB_PORT=3306
export DB_USER=root
export DB_PASSWORD=yourpassword
export DB_NAME=syedfreight
export PORT=3000
export JWT_SECRET=change-me-in-prod

# 3. Create the database
mysql -u root -p -e "CREATE DATABASE syedfreight"

# 4. Apply the schema (see db/schema.sql if present, or the CREATE TABLE
#    statements in the project history). The app does NOT auto-migrate.

# 5. Start
npm start
```

Open `http://localhost:3000`.

---

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@syedfreight.com` | `admin123` |
| Merchant (Tariq Textiles) | `hamza@tariqtextiles.pk` | `demo1234` |

Public tracking numbers to try: `SFPK000001` (delivered), `SFPK000002` (in transit), `SFPK000003` (pending payment).

---

## Pricing model

| Component | Rate |
|---|---|
| Base fare | Rs. 250 |
| Per kilometre | Rs. 35 |
| Per kilogram | Rs. 25 |
| Minimum | Rs. 500 |

Distance is calculated via the haversine formula from pickup/drop lat-lng.

---

## License

MIT — do whatever you want, no warranty.
