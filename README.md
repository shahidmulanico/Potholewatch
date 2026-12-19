# PotholeWatch India

Open road-condition mapping platform built as a college project at **MGMCET, Panvel, Navi Mumbai**.
Robot cars equipped with an **ESP32 + NEO-6M GPS + pothole sensor** record potholes with GPS coordinates and send them over Wi-Fi to this public website. Anyone can explore the map and state-level data. Registered users can connect their own robot cars using a personal API key.

**100% Free to Run** — OpenStreetMap tiles (no API key), bundled India states GeoJSON (`@turf/boolean-point-in-polygon`, no external geocoding API), SQLite for dev (PostgreSQL-ready), and free hosting on Render or Vercel.

---

## Project Team

- **College:** MGMCET, Panvel, Navi Mumbai
- **Class Teacher:** Sharvari More
- **Team Members:** Shahid Mulani, Bhavik Thali, Ronak Mhatare, Yash Gawand, Om Gawand

---

## Tech Stack

- **Frontend:** React (Vite) + Tailwind CSS + React Router + Leaflet (`react-leaflet` + `react-leaflet-cluster`)
- **Backend:** Node.js + Express + Helmet + CORS + Express Rate Limit
- **Database:** SQLite (`sql.js` — pure WASM, no C++ compiler needed, saves to a real `.sqlite` file, cleanly isolated in `backend/src/db.js` for easy migration to PostgreSQL)
- **Auth:** JWT + bcrypt password hashing + `x-api-key` for robot car uploads
- **State Detection:** Offline bundled GeoJSON of all **28 States + 8 Union Territories** using `@turf/boolean-point-in-polygon`
- **Hardware:** ESP32 DevKit + NEO-6M GPS + HC-SR04 Ultrasonic Sensor (`/robot`)

---

## Folder Structure

```text
potholewatch-india/
├── backend/
│   ├── data/india-states.geojson       # Bundled 36 Indian states & UTs polygons
│   ├── src/
│   │   ├── config.js                   # Env vars & defaults
│   │   ├── db.js                       # SQLite schema & helpers
│   │   ├── geo.js                      # State detection & 5m duplicate filter
│   │   ├── seed.js                     # 62 potholes across 5 states + admin & demo user
│   │   ├── server.js                   # Express entry point
│   │   ├── middleware/                 # JWT auth, admin guard, x-api-key, rate limiting
│   │   ├── routes/                     # auth, potholes, stats, cars, contact, admin
│   │   └── utils/validators.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/                 # Navbar, Footer, PotholeMap, StatusBadge, etc.
│   │   ├── lib/                        # api.js, auth.jsx, constants.js
│   │   └── pages/                      # Home, Map, States, StateDetail, Login, Register, Dashboard, Contact, About, Admin
│   ├── .env.example
│   └── package.json
├── robot/potholewatch_esp32/
│   └── potholewatch_esp32.ino          # ESP32 Arduino sketch (NEO-6M GPS + batch POST)
├── render.yaml                         # Free Render deployment blueprint
└── README.md
```

---

## Local Setup (Install, Seed, Run)

### 1. Backend

```bash
cd potholewatch-india/backend
npm install
cp .env.example .env      # On PowerShell: Copy-Item .env.example .env
npm run seed              # Creates SQLite DB with 62 sample potholes, admin & demo user
npm run dev               # Runs on http://localhost:5000
```

> Note: `npm start` also auto-seeds the database if it is empty. To wipe and re-seed fresh sample data anytime, run `node src/seed.js --force`.

### 2. Frontend

Open a second terminal:

```bash
cd potholewatch-india/frontend
npm install
npm run dev               # Runs on http://localhost:5173 (proxies /api -> localhost:5000)
```

Open **http://localhost:5173** in your browser.

### Default Seeded Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@potholewatch.in` | `admin123` |
| Demo User | `demo@potholewatch.in` | `demo123` |

Demo Car API Key: `pw_demo_mgmcet_panvel_rover_001`

---

## API Reference

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register user + first robot car, returns JWT & API key |
| `POST` | `/api/auth/login` | Public | Log in, returns JWT & user's cars |
| `GET` | `/api/auth/me` | JWT | Current user profile & cars |
| `POST` | `/api/potholes` | `x-api-key` | Upload single pothole OR batch (`{ potholes: [...] }`). Returns `201` with `saved` & `skipped` counts |
| `GET` | `/api/potholes?state=&status=&search=` | Public | List potholes with filters |
| `PATCH` | `/api/potholes/:id/status` | Admin JWT | Update status (`Reported` / `In progress` / `Fixed`) |
| `DELETE` | `/api/potholes/:id` | Admin JWT | Delete a pothole |
| `GET` | `/api/stats` | Public | Total potholes, cars, states covered, % fixed, per-state counts |
| `GET` | `/api/states` | Public | All 36 Indian states & UTs with pothole counts |
| `GET` | `/api/cars` | JWT | Logged-in user's connected cars & API keys |
| `POST` | `/api/cars` | JWT | Add another car and generate a new API key |
| `GET` | `/api/cars/potholes` | JWT | Potholes & upload history for logged-in user's cars |
| `POST` | `/api/contact` | Public | Submit contact form |
| `GET` | `/api/contact` | Admin JWT | View all contact messages |
| `GET` | `/api/admin/users` | Admin JWT | List users with car & pothole counts |
| `PATCH` | `/api/admin/users/:id/role` | Admin JWT | Change user role (`user` / `admin`) |
| `POST` | `/api/admin/test-pothole` | Admin JWT | Insert a random pothole in India for testing |

### Example Robot Batch Upload

```bash
curl -X POST http://localhost:5000/api/potholes \
  -H "Content-Type: application/json" \
  -H "x-api-key: pw_demo_mgmcet_panvel_rover_001" \
  -d '{"potholes":[{"latitude":19.0330,"longitude":73.0297,"timestamp":"2026-12-19T10:30:00Z"}]}'
```

### Example Single Upload

```bash
curl -X POST http://localhost:5000/api/potholes \
  -H "Content-Type: application/json" \
  -H "x-api-key: pw_demo_mgmcet_panvel_rover_001" \
  -d '{"latitude":19.0330,"longitude":73.0297}'
```

Duplicate potholes within **~5 metres** of an existing one (or earlier item in the same batch) are automatically skipped.

---

## ESP32 Robot Car Setup (`/robot`)

1. Open `robot/potholewatch_esp32/potholewatch_esp32.ino` in the Arduino IDE.
2. Install libraries from **Sketch → Include Library → Manage Libraries**:
   - `TinyGPSPlus` (by Mikal Hart)
   - `ArduinoJson` (by Benoit Blanchon)
3. Update these 4 constants at the top of the sketch:
   - `WIFI_SSID` and `WIFI_PASSWORD`
   - `API_URL` (your deployed public backend URL, e.g. `https://potholewatch-india-api.onrender.com/api/potholes`)
   - `CAR_API_KEY` (copied from your Dashboard)
4. Wire NEO-6M GPS TX → GPIO 16 (RX2), RX → GPIO 17 (TX2), HC-SR04 TRIG → GPIO 5, ECHO → GPIO 18 (with 1k/2k voltage divider).
5. Upload to **ESP32 Dev Module**.

---

## Free Deployment (Render / Vercel)

So the ESP32 robot can call your website from any mobile hotspot, deploy to a public HTTPS URL:

### Option A: Both on Render (Free Tier — using `render.yaml`)
1. Push `potholewatch-india/` to a GitHub repository.
2. Sign in to [render.com](https://render.com) (free, no card required for static sites / free web services).
3. Click **New → Blueprint**, select your GitHub repo, and apply `render.yaml`.
4. Render deploys:
   - Backend API: `https://potholewatch-india-api.onrender.com`
   - Frontend site: `https://potholewatch-india.onrender.com`
5. Put the backend URL in your ESP32 sketch's `API_URL`.

> Tip: Render's free web service has an ephemeral disk, so `server.js` automatically re-seeds the 62 sample potholes on restart. For permanent cloud storage in production, switch `backend/src/db.js` to a free PostgreSQL database (e.g. Neon or Supabase).

### Option B: Backend on Render + Frontend on Vercel
1. Deploy `backend/` on Render as a Web Service (`npm install` / `npm start`), setting `JWT_SECRET` and `CORS_ORIGIN` (your Vercel URL).
2. Import `frontend/` on [vercel.com](https://vercel.com), set framework to **Vite**, and add environment variable `VITE_API_URL=https://YOUR-BACKEND.onrender.com`.
3. Add a `vercel.json` rewrite rule (`"/*"` → `"/index.html"`) so React Router deep links like `/states/maharashtra` work on refresh.
