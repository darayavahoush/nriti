# Nriti — Student Wellbeing & Suicide Prevention PWA

**Live app:** [nriti.vercel.app](https://nriti.vercel.app)

Nriti is a calm, offline-resilient Progressive Web App built for Indian college students (**18+ pilot**). It combines private, non-habit-forming emotional first aid with instant pathways to verified, affordable human support—never companion personas, streaks, or guilt notifications.

---

## Core Safety & Privacy Principles
- **Transparent AI, never clinical replacement:** Always discloses it is an AI (not a therapist or doctor), never diagnoses, and never prescribes.
- **3-tier server-side risk detection:** Evaluates English, Hindi, and Hinglish messages in `server/safety.js`. Urgent self-harm, overdose, assault, or coercion immediately returns a fixed clinician-approved reply with **Tele-MANAS `14416`** and **`112`** and opens the urgent help modal.
- **Offline safety everywhere:** Urgent help (`14416`, `112`), breathing/grounding exercises, private journal, articles, and emergency chat fallback work offline via `public/sw.js`.
- **College-independent care:** Supports full **Independent Student** mode (`INDEPENDENT`) alongside college codes, linking students to free NGOs and sliding-scale Indian counsellors starting from `₹100/session`.
- **Privacy by design:** Minimum data, **AES-256-GCM** encrypted chat storage, 90-day automatic chat purge, one-tap session/account deletion, `48px+` accessible touch targets (`18px+` body text, reduced motion), and `k >= 10` cohort anonymization on college dashboards.

---

## Key Features
- **Scene-Based Safe Space (`HomeView` + 12 Moods):** Illustrated sanctuaries (`Monsoon Verandah`, `Starry Night`, `Fantasy Romance`, `Velvet Goth`, `Victorian Parlour`, `GTA Vice Nights`, `Seoul Dusk`, `Sunset Coast`, `Botanical Conservatory`, `Frontier Camp (RDR)`, `Studio Meadow`, `Neon Alley Refuge`) with custom particles, ambient Web Audio soundscapes, and clickable room stickers (hold/focus for labels).
- **Talk It Through (`ChatView` + `TherapyStudio`):** Concise Azure OpenAI (`gpt-4.1-mini`) / rule-grounded listener that explores context before opening tailored inline interventions (DBT STOP, CBT ABC, Circle of Control, Defusion, Self-Compassion, Radical Acceptance, Values Compass, RAIN, Cyclic Sigh, JPMR, Mirror Care) and wraps looping chats into a focused activity roadmap.
- **Get Help & Therapist Session Prep (`HelpView` + `therapistPdf.js`):**
  - Search free helplines and `₹100+` sliding-scale counsellors across India by city, type, cost, language, **PIN code / area**, or browser geolocation (Haversine distance sorting) + 1-tap intake text scripts.
  - **Therapist Add-on:** Save your own therapist's contact, generate a private vintage-lithograph **PDF clinical session summary**, or export an `.ics` next-session reminder—generated entirely client-side.
- **No-AI Corner (`LearnView`, `PaperDeskView`, `BrainGamesView`):** Self-screenings (`PHQ-9` with item-9 urgent override, `GAD-7`, `UCLA-3`, `Self-Image`), Rorschach inkblots, clinician-reviewed & MANAS psychoeducation articles, printable/offline paper therapy activities, `60 BPM` sleep audio + personal voice affirmations, and short dopamine focus resets for exam blocks.
- **Pilot Feedback & Dashboard (`FeedbackDialog`, `DashboardView`):** Persistent feedback inbox backed by **Azure Cosmos DB** (`server/cosmosFeedback.js`) alongside the `k >= 10` anonymized college dashboard.

---

## Repository Structure

```text
nriti/
├── api/
│   └── index.js                # Vercel serverless entrypoint (exports Express app)
├── db/
│   └── schema.sql              # Reference PostgreSQL + pgvector schema
├── docs/
│   ├── ARCHITECTURE.md         # Safety tiers, encryption, API routes, & offline SW design
│   └── PROMPTS.md              # Initial lithograph asset & build prompt notes
├── public/
│   ├── assets/                 # Scene, myth, plate, & inkblot lithograph artwork
│   ├── icons/                  # Neutral discreet PWA app icon
│   ├── manifest.webmanifest    # PWA manifest
│   └── sw.js                   # Service worker (nriti-offline-v30)
├── server/
│   ├── data/                   # Seeded reviewed articles, colleges, & Indian referrals
│   ├── routes/                 # Modular Express routers (auth, chat, help, content, me, voice, feedback, admin)
│   ├── ai.js                   # Prompting, situation routing, anti-looping & action cards
│   ├── app.js                  # Express app wiring & security headers
│   ├── config.js               # Environment & safety defaults
│   ├── cosmosFeedback.js       # Azure Cosmos DB REST client for pilot feedback
│   ├── crypto.js               # AES-256-GCM encryption & HMAC token helpers
│   ├── index.js                # Node HTTP server entrypoint
│   ├── middleware.js           # Auth guard & API rate limiter
│   ├── safety.js               # 3-tier EN/HI/Hinglish risk classifier & PHQ-9 scoring
│   └── store.js                # Local encrypted JSON store & 90-day cleanup
├── src/
│   ├── components/             # Vanilla JS UI views & dialogs
│   ├── i18n/                   # English, Hindi, & Hinglish UI strings
│   ├── lib/                    # API client, Web Audio, Canvas scenes, PDF/ICS builder, voice
│   ├── styles/                 # Lithograph design tokens & responsive styling
│   └── main.js                 # App shell, routing, offline listeners & service worker setup
├── tests/
│   └── safety.test.js          # Node test suite (safety, E2E API, coherence, directory)
├── index.html
├── render.yaml                 # Render blueprint deployment config
├── vercel.json                 # Vercel Vite + Express service routing config
└── vite.config.js
```

---

## Local Development

```bash
npm install
cp .env.example .env.local   # Add Azure OpenAI / Cosmos keys if testing live AI & DB
npm run build                # Builds frontend into dist/
npm test                     # Runs Node unit & API integration tests
npm run dev                  # Starts API + built static app at http://localhost:3001
```

For hot-reloading Vite development alongside the API server:
```bash
npm run dev:client           # Runs Vite at http://localhost:5173 (proxies /api -> :3001)
```

### Demo Credentials (College Pilot)
- **Independent Student (no campus link):** `INDEPENDENT`
- **Pilot College Codes:** `PILOT01`, `PILOT02`, `DEMO18`
- **College Admin Dashboard / Feedback Inbox:** `PILOT-DEAN-2026` (or `NRITI_ADMIN_CODE` env var)

---

## Deployment

- **Vercel (`vercel.json` + `api/index.js`):** Serves the Vite SPA from `dist/` and mounts the Express API via serverless `api/index.js`. Set secrets in Vercel environment variables (`NRITI_ENCRYPTION_KEY`, `NRITI_AUTH_SECRET`, `NRITI_ADMIN_CODE`, `AZURE_OPENAI_*`, `AZURE_COSMOS_*`, optional `AZURE_SPEECH_*`).
- **Render (`render.yaml`):** Ready-to-deploy Node web service (`npm ci && npm run build` -> `npm start`, health check `/api/health`).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for clinical guardrails, API endpoints, and storage details.
