# Robert Mburu Njoroge — Murang'a Senatorial Campaign 2027

Responsive personal profile and senatorial campaign website built with **React + Vite**, modern CSS, **Lucide React** icons, and a **zero-dependency Node.js backend API** (`server/index.js`) for persistent video management and secure Safaricom Daraja M-Pesa STK Push integration.

## Commands

```bash
npm install      # Install frontend dependencies
npm run dev      # Start Vite dev server (http://localhost:5173, proxies /api & /uploads to :3001)
npm run server   # Start Node API server (http://localhost:3001)
npm run build    # Build production bundle to dist/
npm run preview  # Preview the static production bundle locally
npm start        # Run production server serving both API & dist/ on PORT (default 3001)
```

## Features

1. **Personal Branding First** — Homepage and navbar prioritize Robert Mburu Njoroge's name, official portrait, biography, and experience. The official **DCP — SKIZA WAKENYA** party logo is positioned under **Political Affiliation** inside the About section and footer.
2. **Expandable Manifesto Pillars** — All six manifesto pillars render as accessible, mobile-friendly accordions collapsed by default to minimize scrolling, with full verbatim commitments and attached video explainers.
3. **Private Admin Dashboard (`/admin` & `/admin/login`)** — Protected by **email + password** authentication with server-side `scrypt`-salted password hashes, `HttpOnly; SameSite=Lax` opaque session cookies, CSRF origin verification, and **Role-Based Access Control (`super_admin`, `editor`)**.
   - Public registration and automatic account creation are **disabled**.
   - Unauthenticated visitors to `/admin` are redirected to `/admin/login`.
   - All admin API endpoints (`POST/PUT/DELETE /api/videos`, uploads, `/api/admin/*`) enforce authentication and roles on the backend.
   - `editor` can manage videos and uploads; `super_admin` also has access to **M-Pesa Contributions** and **Administrators** directory/status.
   - Create administrator accounts manually from the server terminal:
     ```bash
     npm run create-admin
     ```
   - Public website (`/`) remains completely accessible without logging in.
4. **Accessible Video Integration** — Responsive 16:9 click-to-play YouTube embeds (`youtube-nocookie.com`) and native HTML5 `<video controls preload="metadata" playsInline>` players. Videos never autoplay with sound on load.
5. **Safaricom Daraja M-Pesa Contributions (`#support`)** — Server-side STK Push initiation and verified callback handling with zero credentials exposed in frontend code and zero simulated payments.

## Environment Configuration (`.env`)

Copy `.env.example` to `.env` and populate the required values before starting the server:

```bash
cp .env.example .env
```

### Admin Dashboard
- `NODE_ENV` — Set to `production` in deployment (enables `Secure` flag on session cookies)
- `PORT` — API server port (default `3001`)
- `ALLOWED_ORIGIN` — Allowed frontend origin for CORS & CSRF protection
- `MAX_VIDEO_UPLOAD_MB` — Maximum video upload size in MB (default `50`)
- Create accounts manually via `npm run create-admin` (stored hashed in `server/data/admins.json`, gitignored)

### Safaricom Daraja API (M-Pesa STK Push)
- `MPESA_ENV` — `sandbox` or `production`
- `MPESA_CONSUMER_KEY` — From [Safaricom Developer Portal](https://developer.safaricom.co.ke/)
- `MPESA_CONSUMER_SECRET` — From Safaricom Developer Portal
- `MPESA_SHORTCODE` — Paybill or Till `BusinessShortCode` (sandbox: `174379`)
- `MPESA_PASSKEY` — Lipa Na M-Pesa Online Passkey
- `MPESA_TRANSACTION_TYPE` — `CustomerPayBillOnline` (Paybill) or `CustomerBuyGoodsOnline` (Till)
- `MPESA_PARTY_B` — Till number if different from `MPESA_SHORTCODE`
- `MPESA_CALLBACK_URL` — Public **HTTPS** URL pointing to `/api/mpesa/callback`
- `MPESA_CALLBACK_TOKEN` — Optional shared secret query token for callback verification
- `MPESA_ACCOUNT_REFERENCE` — Short alphanumeric reference (default `MURANGA2027`)

> **Important:** Contributions are marked `COMPLETED` only after Safaricom sends a verified callback matching `CheckoutRequestID`, `MerchantRequestID`, receipt number, and exact amount.

## Official Assets
- Candidate portrait: `public/images/mburu-njoroge-portrait.jpg`
- Party logo (Political Affiliation): `public/images/dcp-logo.png`
- Manifesto PDF: `public/documents/muranga-transformation-manifesto.pdf`
