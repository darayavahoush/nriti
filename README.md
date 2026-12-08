# Nriti — Student Wellbeing & Suicide Prevention PWA (College Pilot)

Nriti is a calm, mobile-first Progressive Web App (PWA) for Indian college students (18+ pilot). It helps students handle everyday struggles early and guides anyone in ongoing or urgent distress to real human help—never streaks, never guilt notifications, never companion personas.

## Pilot Rules & Design Principles
- **Support, not therapy:** Nriti always identifies as an AI, never diagnoses, and never prescribes.
- **Safety first:** Server-side 3-tier risk detection (`everyday`, `ongoing`, `urgent`) in English, Hindi, and Hinglish. Urgent cases immediately receive clinician-approved fixed replies with **Tele-MANAS 14416** and **112**.
- **Privacy by design:** Minimum data, AES-256-GCM encrypted chat storage (key separate from DB), 90-day chat retention, one-tap chat/account deletion, and k-anonymity (`10+` students) on the college compliance dashboard.
- **No-AI corner & offline resilience:** Helplines, breathing/grounding exercises, task breaker, private journal, mood/sleep log (no streaks), self-tests (PHQ-9, GAD-7, UCLA-3), and reviewed articles work offline and without opening AI chat.

## Running Locally
```bash
npm install
npm run build
npm test
npm run dev
```
Then open `http://localhost:3001` (or run `npm run dev:client` alongside `npm run dev` for Vite HMR on `http://localhost:5173`).

Demo college codes: `PILOT01`, `PILOT02`, `DEMO18`  
Demo college admin code: `PILOT-DEAN-2026`

## Azure & Cloudflare Deployment Mapping
- **Web app:** Deploy `dist/` (`npm run build`) to Cloudflare Pages.
- **API:** Deploy `server/` to Azure Container Apps (`0.5 vCPU, 1 GB`).
- **Database:** Provision Azure Database for PostgreSQL (`B1ms`) with `pgvector` using `db/schema.sql`.
- **AI & Secrets:** Configure `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, `NRITI_ENCRYPTION_KEY`, and `NRITI_AUTH_SECRET` via Azure Key Vault.
