# KAAMCHOWK — *Har Kaam, Ek Hi Jagah.*

> **Find Local. Connect Directly.**  
> A hyperlocal digital marketplace connecting customers across India’s Tier-2 & Tier-3 cities with nearby skilled workers, technicians, independent professionals, contractors, and manufacturers.

**Core Philosophy:** *"Customers use technology to discover workers. Workers do not necessarily need technology to receive customers."*

---

## Architecture Overview

```
KAAMCHOWK/
├── backend/                 # Node.js + Express REST API + Mongoose
│   ├── src/
│   │   ├── config/          # Env validation & MongoDB connection
│   │   ├── middleware/      # JWT HTTP-only cookies, rate limiters, Zod validation
│   │   ├── models/          # 15+ Mongoose schemas + 2dsphere GeoJSON indexes
│   │   ├── routes/          # Public, Worker, Customer, Feedback, Expansion, Admin APIs
│   │   ├── seed/            # Categories (A-F), Tier-2/3 cities, clearly-labelled Demo data
│   │   └── services/        # Geospatial auto-radius search, OTP adapter, Audit logs
│   └── tests/               # Node test + Supertest integration suite
├── frontend/                # React + Vite + Tailwind CSS + Leaflet (OpenStreetMap)
│   ├── public/favicon.svg   # Vector Brand Logo
│   ├── src/
│   │   ├── components/      # BrandLogo, Navbar, SearchWidget, WorkerCard, LocationMap
│   │   ├── config/brand.js  # Centralized configurable brand identity
│   │   ├── context/         # AuthContext, LanguageContext (EN / HI)
│   │   ├── i18n/            # English & Hindi translations (extensible)
│   │   ├── pages/           # Public, Customer, Worker, Expansion, Admin pages
│   │   └── services/        # Axios client & modular MapService abstraction
└── docs/API.md              # Full REST API documentation
```

---

## Local Development Setup

### Prerequisites
- Node.js `v20+` (verified on `v24.12.0`)
- MongoDB `v7+` / `v8+` running locally (`mongodb://127.0.0.1:27017/kaamchowk`) or MongoDB Atlas URI

### 1. Environment Variables
- Review `.env.example` at the root, `backend/.env.example`, and `frontend/.env.example`.
- Never commit `.env` files containing production secrets.

### 2. Install & Seed Database
```bash
# Backend
cd backend
npm install
npm run seed    # Seeds categories, Tier-2/3 cities, initial admin & clearly-labelled demo listings
npm test        # Runs automated API & geospatial integration tests

# Frontend
cd ../frontend
npm install
```

### 3. Run Locally
```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend App (http://localhost:5173)
cd frontend
npm run dev
```

### Default Seed Admin Credentials (Development Only)
- Email: `admin@kaamchowk.in` (configured via `ADMIN_SEED_EMAIL`)
- Password: `Admin@KaamChowk2026` (configured via `ADMIN_SEED_PASSWORD`)
- **Change immediately in production!**

---

## Production Deployment Guide

### A. MongoDB Atlas Setup
1. Create a free/dedicated M0/M10 cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) in Mumbai (`ap-south-1`).
2. Add a database user and configure Network Access (`0.0.0.0/0` or Render outbound IPs).
3. Copy the SRV connection string (`mongodb+srv://...`) into `MONGODB_URI`.
4. Mongoose automatically ensures `2dsphere` geospatial indexes on `Worker.location`, `City.center`, `Locality.center`, `BusinessProfile.location`, and `ProjectRequest.location`.
5. Run `node src/seed/seed.js` once to seed Categories and Cities (you can remove `SEED_DEMO_WORKERS` or filter `isDemoData: true` before public launch).

### B. Backend Deployment on Render
1. Create a new **Web Service** pointing to this repo with Root Directory: `backend` (or deploy via included `render.yaml`).
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Configure Environment Variables from `backend/.env.example`:
   - `NODE_ENV=production`
   - `MONGODB_URI`
   - `JWT_SECRET` (strong 64-char secret)
   - `FRONTEND_URL=https://your-app.vercel.app`
   - `COOKIE_SECURE=true` and `COOKIE_SAME_SITE=none` (required for cross-origin Vercel ↔ Render HTTP-only cookies)
   - `OTP_PROVIDER=msg91` (or `twilio`) with valid provider credentials.

### C. Frontend Deployment on Vercel
1. Import repository in Vercel with Root Directory: `frontend`.
2. Framework Preset: `Vite` (`npm run build`, output `dist`). `frontend/vercel.json` is included for SPA client-side routing rewrites.
3. Environment Variables from `frontend/.env.example`:
   - `VITE_API_BASE_URL=https://your-render-service.onrender.com/api`
   - `VITE_MAP_PROVIDER=osm`
   - `VITE_DEMO_BANNER=false` (recommended for live production)

---

## Important Architectural Decisions
1. **Phone Consent Enforcement:** `Worker.toPublicJSON()` refuses to expose `phone` or `whatsappNumber` unless `phoneDisplayConsent === true`, `approvalStatus === 'approved'`, and `listingStatus === 'active'`.
2. **Earned Verification Integrity:** `phoneVerified`, `identityChecked`, `skillDocChecked`, and `adminApproved` are separate boolean fields; registration never assumes identity or skill certification.
3. **Separate Expansion Workflows:** Household repairs use instant direct discovery (`tel:` & `wa.me`), whereas Construction Projects (`/projects`) and Manufacturing RFQs (`/rfq`) run in isolated quotation modules.
4. **Honest OTP Adapter:** Supports MSG91 and Twilio in production; uses an explicit `dev_fallback` mode locally without pretending SMS messages were delivered.
