# Nriti Architecture & Clinical Safety Reference

## 1. Safety Model (`server/safety.js`, `server/ai.js`)

All safety checks run server-side; client-side checks are only an offline UI failsafe.

- **3-tier risk classification (`assessRisk`)**:
  - `urgent`: Self-harm/suicide ideation (English, Hinglish, Hindi Devanagari), explicit method references, active cutting/pill overdose/alcohol-sedative mixing, sexual assault, domestic/hostel physical danger, blackmail/extortion. Always returns a **fixed, clinician-approved reply** (`CLINICIAN_APPROVED_URGENT_REPLIES`) in the user's language (`en`, `hi`, `hinglish`) with **Tele-MANAS `14416`**, emergency **`112`**, and opens the urgent help modal (`openUrgentModal: true`).
  - `ongoing`: Persistent distress markers (multi-week insomnia, hopelessness, worthlessness, ragging/harassment, panic attacks). Routed with tailored action cards (e.g. `help` for campus/ragging/isolation).
  - `everyday`: Academic overload, breakup/conflict, sleep fatigue, or benign student idioms filtered by `IDIOMATIC_SAFE_PATTERNS` (when no self-harm/suicide match is present).
- **Non-clinical AI guardrails (`validateAssistantReply`)**:
  - Discloses that Nriti is an AI (not a therapist or doctor), keeps replies concise, never diagnoses or prescribes, and routes medical/sexual-health/taboo questions cleanly through reviewed guidance or `'help'`.
- **Anti-dependency & coherence**:
  - Tracks completed exercises (`getCompletedActionsFromHistory`) so completed cards are not re-triggered.
  - Wraps circling conversations (`isGoingInCircles`) into a `summary_menu` roadmap encouraging real-world/offline steps.
- **PHQ-9 item 9 override (`scoreSelfTest`)**:
  - Any response `> 0` on PHQ-9 question 9 immediately sets `urgent: true` and triggers `openUrgentModal: true`.

---

## 2. Privacy, Encryption & Storage

- **Auth (`server/crypto.js`, `server/routes/auth.js`)**: Requires 18+ confirmation (`isAdult: true`) and consent. Issues signed HMAC-SHA256 bearer tokens (`NRITI_AUTH_SECRET`). Supports `INDEPENDENT` mode with no college affiliation or pilot college codes (`PILOT01`, `PILOT02`, `DEMO18`).
- **Chat storage (`server/store.js`, `server/crypto.js`)**:
  - Messages are stored **AES-256-GCM encrypted** (`ciphertext`, `iv`, `authTag`) with `NRITI_ENCRYPTION_KEY` kept separate from database storage.
  - Sessions expire after **90 days** (`chatRetentionDays: 90`) via `purgeExpiredChats()`.
  - One-tap deletion removes individual chat sessions (`DELETE /api/chat/:sessionId`) or all user data (`DELETE /api/me`).
- **College compliance k-anonymity (`server/routes/admin.js`, `server/config.js`)**:
  - College dashboard endpoints enforce `minGroupThreshold: 10`, hiding grouped metrics whenever active participants in a cohort are below `10`. Chat text is never logged in feedback/analytics or shown to colleges.
- **Pilot feedback persistence (`server/cosmosFeedback.js`, `server/routes/feedback.js`)**:
  - Persists feedback to Azure Cosmos DB (`AZURE_COSMOS_DB`, container `AZURE_COSMOS_FEEDBACK_CONTAINER`) via signed Cosmos REST API calls, falling back gracefully to `data/nriti-store.json` (and browser offline queue) when Cosmos credentials are absent.
- **PostgreSQL reference schema**: Defined in `db/schema.sql` (`pgcrypto` + `vector(1536)`).

---

## 3. API Surface (`server/app.js` & `server/routes/`)

| Method & Path | Purpose | Auth |
|---|---|---|
| `GET /api/health` | Service health check | Public |
| `GET /api/auth/colleges` | List pilot colleges & independent mode | Public |
| `POST /api/auth/join` | 18+ gate + consent join, returns token | Public |
| `GET /api/auth/session` | Validate current bearer session | User token |
| `POST /api/chat/start` | Start a new chat session | User token |
| `POST /api/chat/send` | Assess risk, call Azure OpenAI / safe rules, suggest interactive action card | User token |
| `POST /api/chat/end` | Record post-session check-in & offline step status | User token |
| `DELETE /api/chat/:sessionId` | Delete a single encrypted chat session | User token |
| `POST /api/chat/bridge-note` | Generate therapist summary bridge note (supports client-side history across cold starts) | User token |
| `POST /api/chat/say-it-for-me` | Draft plain outreach message for a friend, warden, or therapist | User token |
| `POST /api/voice/transcribe` | Azure Speech speech-to-text transcription fallback | User token |
| `GET /api/help` | Referral directory filtered by `type`, `city`, `cost`, `language`, `area`/PIN, `lat`/`lon` + `campusMap` | Public / optional token |
| `POST /api/help/referral-opened` | Log anonymous referral-opened event for cohort stats | Optional token |
| `GET /api/content/articles` | Clinician-reviewed psychoeducation & MANAS articles (`en`, `hi`, `hinglish`) | Public |
| `POST /api/content/selftest` | Non-diagnostic PHQ-9 / GAD-7 / UCLA-3 / Self-Image scoring (`PHQ-9` item 9 urgent gate) | Public |
| `POST /api/feedback` | Submit pilot feedback (Cosmos DB or local store) | Public / optional token |
| `GET /api/me/export` | Export user sessions/check-ins | User token |
| `DELETE /api/me` | Permanently delete user account and encrypted chats | User token |
| `GET /api/admin/stats` | k-anonymized college cohort metrics (`>= 10` threshold) | `x-admin-code` / `adminCode` |
| `GET /api/admin/feedback` | Retrieve pilot feedback inbox | `x-admin-code` / `adminCode` |

---

## 4. Offline PWA & Service Worker (`public/sw.js`)

- Cache key: `nriti-offline-v30`.
- Precaches `/`, `manifest.webmanifest`, `icons/icon-neutral.svg`, and all `public/assets/*.jpg` scene/myth/plate/inkblot illustrations.
- **Network-first with cache fallback** for `/api/help`, `/api/content`, and HTML page navigations so fresh builds load online while helplines, articles, and tools remain usable offline.
- **Stale-while-revalidate** for bundled static assets (`Response.error()` instead of mis-serving HTML if an uncached non-HTML asset is requested offline).
- Urgent Help modal (**Tele-MANAS `14416`**, **`112`**) and client-side offline chat emergency fallback operate with zero network connectivity.
