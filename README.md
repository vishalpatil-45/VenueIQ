# VenueIQ — Smart Stadium AI Assistant 🏟️

> **Hackathon Submission** · Theme: Physical Event Experience

[![Google Cloud Run](https://img.shields.io/badge/Deploy-Cloud%20Run-4285F4?logo=google-cloud)](https://cloud.google.com/run)
[![Gemini 1.5 Flash](https://img.shields.io/badge/AI-Gemini%201.5%20Flash-orange?logo=google)](https://ai.google.dev)
[![Firebase](https://img.shields.io/badge/DB-Firebase%20Realtime-FFCA28?logo=firebase)](https://firebase.google.com)

---

## Chosen Vertical: Physical Event Experience

## Problem Statement

Stadium attendees at major cricket events like IPL face a frustrating experience:
- Long, unpredictable queues at food stalls and restrooms
- No real-time crowd visibility — leading to overcrowding in specific zones
- Poor navigation inside large stadiums (Wankhede seats 33,000+)
- Emergency situations where attendees don't know where to go
- Language barriers for non-English speaking fans
- Lost items with no intelligent recovery system

**Result:** Fans spend more time stressed than watching cricket.

## Solution Overview

VenueIQ is a mobile-first AI-powered stadium companion that gives every attendee real-time, personalized intelligence to navigate the venue, avoid crowds, find facilities, and enjoy the event to the fullest.

The app uses **Google Gemini 1.5 Flash** as an AI brain with live stadium context constantly injected into the system prompt, making every response uniquely aware of the current crowd conditions, active alerts, and match timeline.

---

## Key Features

- 🤖 **AI Stadium Assistant** — Gemini 1.5 Flash chat with streaming responses, voice input/output, and real-time context injection (crowd, alerts, schedule)
- 🗺️ **Live Crowd Heatmap** — Google Maps-style interactive heatmap of 8 stadium zones with pulsing animations and density popups
- 🧭 **Smart Routing Engine** — Dijkstra's algorithm weighted by live crowd density; shows step-by-step walking directions in < 2 seconds
- ⏱️ **Wait Time Predictor** — Live wait times for 13 facilities, color-coded Green/Amber/Red, with AI "Best Alternative" suggestions
- 🚨 **Live Alerts System** — Firebase Realtime push alerts with severity levels; auto-expire after 30 minutes
- 📅 **Event Timeline** — IPL match schedule with countdown timer, crowd prediction bars, and YOU ARE HERE indicator
- 💺 **Seat Navigator** — Enter your seat and instantly see nearest restroom, food, exit, and medical with one-tap routing
- 📈 **Crowd Surge Prediction** — Rule-based ML algorithm forecasting density 15 min ahead with 60-min sparkline charts
- 🔍 **Lost & Found AI Locator** — Describe item by text or voice; Gemini extracts features, matches against database with confidence %; QR code for reports
- 🌐 **Multilingual AI** — Auto-detects browser language; Gemini responds in English, Hindi, or Marathi; full UI i18n
- ♿ **Accessibility Mode** — WCAG AA compliant; high contrast, 18px text, screen reader optimized, Web Speech API TTS/STT
- 🔔 **Smart Notifications Center** — Real-time Firebase notifications with unread count and preference management

---

## Google Services Used

| Service | How it's used |
|---|---|
| **Gemini 1.5 Flash** | AI assistant chat (streaming), lost item feature extraction, multilingual responses |
| **Firebase Realtime Database** | Live crowd zones, alerts, wait times, lost items, event schedule — all real-time |
| **Firebase Authentication** | Anonymous auth for demo sessions; token verification middleware |
| **Google Maps JavaScript API** | Crowd heatmap with zone overlays, routing visualization |
| **Google Cloud Run** | Serverless deployment with auto-scaling; `PORT=8080` |
| **Google Calendar API** | Event schedule integration (extensible via `/api/schedule`) |

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                  Google Cloud Run                            │
│                                                              │
│  ┌─────────────────┐         ┌──────────────────────────┐   │
│  │  React Frontend  │ ←────→ │  Node.js/Express Server  │   │
│  │  (Vite Build)   │        │                          │   │
│  │                 │        │  Routes:                 │   │
│  │  Components:    │        │  POST /api/chat    →──┐  │   │
│  │  • ChatAssist   │        │  GET  /api/crowd   →──┤  │   │
│  │  • CrowdHeatmap │        │  POST /api/route   →──┤  │   │
│  │  • RoutEngine   │        │  GET  /api/alerts  →──┤  │   │
│  │  • WaitTimes    │        │  GET  /api/waittimes→─┤  │   │
│  │  • EventTime    │        │  POST /api/lostfound→─┘  │   │
│  │  • +7 more      │        │                          │   │
│  └─────────────────┘        │  Services:               │   │
│                              │  ├─ geminiService.js     │   │
│                              │  ├─ firebaseService.js   │   │
│                              │  ├─ routingEngine.js     │   │
│                              │  └─ surgePredictor.js    │   │
│                              └──────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
         │                              │
         ↓                              ↓
┌─────────────────┐         ┌─────────────────────────┐
│  Google Gemini  │         │  Firebase Realtime DB   │
│  1.5 Flash API  │         │                         │
│                 │         │  /venueiq               │
│  • Chat SSE     │         │    /crowd_zones (8)     │
│  • Extraction   │         │    /alerts              │
│  • Multilingual │         │    /wait_times (13)     │
└─────────────────┘         │    /lost_items          │
                             │    /event_schedule      │
                             └─────────────────────────┘
```

---

## How to Run Locally

### Prerequisites
- Node.js 20+
- A Firebase project with Realtime Database enabled
- Google Gemini API key (free at [ai.google.dev](https://ai.google.dev))
- Google Maps API key (optional — heatmap works without it)

### Steps

```bash
# 1. Clone and install
git clone https://github.com/your-username/venueiq
cd venueiq
npm install        # installs root + client dependencies

# 2. Set up environment
cp .env.example .env
# Edit .env with your API keys

# 3. Seed Firebase (happens on first server start automatically)
# Just start the server

# 4. Start development
npm run dev         # starts Express on :8080

# In another terminal:
cd client
npm run dev         # starts Vite on :5173 with proxy to :8080

# 5. Open browser
open http://localhost:5173
```

### Running Tests

```bash
npm test            # runs all Jest tests
npm run test:watch  # interactive watch mode
```

---

## How to Deploy to Cloud Run

### 1. Prerequisites
```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
gcloud services enable run.googleapis.com
```

### 2. Build and Deploy
```bash
# Build the Docker image
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/venueiq

# Deploy to Cloud Run
gcloud run deploy venueiq \
  --image gcr.io/YOUR_PROJECT_ID/venueiq \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars GEMINI_API_KEY=your_key,FIREBASE_PROJECT_ID=your_project,FIREBASE_DATABASE_URL=your_url,ADMIN_PASSWORD=venueiq2026
```

### 3. Set Secret Environment Variables (Production)
```bash
# Store secrets in Secret Manager
echo -n "your_key" | gcloud secrets create GEMINI_API_KEY --data-file=-
gcloud run services update venueiq --set-secrets=GEMINI_API_KEY=GEMINI_API_KEY:latest
```

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | ✅ | Google Gemini 1.5 Flash API key |
| `FIREBASE_API_KEY` | ✅ | Firebase project API key (client-side) |
| `FIREBASE_PROJECT_ID` | ✅ | Firebase project ID |
| `FIREBASE_DATABASE_URL` | ✅ | Firebase Realtime Database URL |
| `GOOGLE_MAPS_API_KEY` | ⬜ | Google Maps API key (heatmap feature) |
| `ADMIN_PASSWORD` | ✅ | Password for `/admin` route (default: venueiq2026) |
| `ALLOWED_ORIGIN` | ✅ | CORS allowed origin (your Cloud Run URL) |
| `PORT` | ⬜ | Server port (default: 8080) |

Client-side env vars (prefix with `VITE_`):
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_DATABASE_URL`
- `VITE_GOOGLE_MAPS_API_KEY`

---

## Assumptions Made

1. **Stadium layout**: Wankhede Stadium is represented as 8 abstract zones (A-H) for the routing graph. Real GPS coordinates would enhance the Maps integration.
2. **Crowd density**: Seeded with realistic demo data. In production, crowd sensors or CV camera feeds would update Firebase in real-time.
3. **Wait times**: Calculated from crowd density × base time formula. Real POS/turnstile data would make this more accurate.
4. **Anonymous auth**: Firebase anonymous auth is used for demo. Production would require proper user accounts.
5. **Calendar API**: Event schedule is seeded in Firebase. Calendar API integration stub is present and extensible.
6. **QR codes**: Lost item QR codes use the `qrserver.com` free API for demo. Production would use the `qrcode` npm package with local generation.

---

## Future Improvements

- 🎥 **Computer Vision Integration** — Use Google Cloud Vision API with stadium camera feeds for real crowd counting
- 📱 **PWA + Push Notifications** — Web push notifications for proactive surge warnings
- 🗺️ **Indoor Maps** — Google Maps Indoor Positioning for precise seat-level navigation
- 💳 **Cashless Payments** — Pre-order food from the app, skip the queue entirely
- 🤝 **Venue Partnership API** — Direct integration with Ticketmaster/BookMyShow for seat sync
- 📊 **Analytics Dashboard** — Post-event crowd flow analysis for stadium management
- 🔊 **Audio Navigation** — Full screen-reader + audio-guided navigation for visually impaired fans
- 🌡️ **Weather Integration** — Google Weather API for real-time precipitation/UV alerts

---

*Built with ❤️ for cricket fans everywhere. MI vs CSK, always a special match! 🏏*
