-- Nriti PostgreSQL Schema (Azure PostgreSQL B1ms with pgvector, Central India)
-- Keep Nriti's database and encryption keys separate from any other apps.
-- Messages are stored AES-256-GCM encrypted; encryption keys live in Azure Key Vault.
-- Chats are purged after 90 days unless required by legal review.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS colleges (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  exam_start DATE,
  exam_end DATE,
  help_map JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  college_code TEXT NOT NULL REFERENCES colleges(code),
  nickname TEXT NOT NULL,
  is_adult_verified BOOLEAN NOT NULL DEFAULT FALSE,
  consent_accepted_at TIMESTAMPTZ,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi', 'hinglish')),
  exam_season_mode BOOLEAN NOT NULL DEFAULT FALSE,
  active_days INTEGER NOT NULL DEFAULT 1,
  last_active_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  post_feeling TEXT CHECK (post_feeling IN ('better', 'same', 'worse')),
  offline_step_completed BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '90 days')
);

-- Encrypted chat messages: ciphertext + iv + auth_tag stored separately from key
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender TEXT NOT NULL CHECK (sender IN ('user', 'assistant', 'system')),
  risk_level TEXT NOT NULL DEFAULT 'everyday' CHECK (risk_level IN ('everyday', 'ongoing', 'urgent')),
  topic TEXT,
  ciphertext TEXT NOT NULL,
  iv TEXT NOT NULL,
  auth_tag TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '90 days')
);

CREATE TABLE IF NOT EXISTS referrals (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role_type TEXT NOT NULL CHECK (role_type IN ('counsellor', 'therapist', 'psychiatrist', 'committee', 'helpline')),
  city TEXT NOT NULL,
  cost_tier TEXT NOT NULL CHECK (cost_tier IN ('free', 'sliding', 'paid')),
  languages TEXT[] NOT NULL,
  contact TEXT NOT NULL,
  notes TEXT NOT NULL,
  college_code TEXT REFERENCES colleges(code)
);

CREATE TABLE IF NOT EXISTS reviewed_articles (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  topic TEXT NOT NULL,
  title JSONB NOT NULL,
  summary JSONB NOT NULL,
  body JSONB NOT NULL,
  reviewer_name TEXT NOT NULL,
  reviewer_role TEXT NOT NULL,
  reviewed_at DATE NOT NULL,
  embedding vector(1536)
);

-- Grouped anonymised telemetry only; NEVER stores chat text or user identifiers.
-- /admin queries MUST enforce HAVING COUNT(DISTINCT ...) >= 10.
CREATE TABLE IF NOT EXISTS anonymised_events (
  id BIGSERIAL PRIMARY KEY,
  college_code TEXT NOT NULL REFERENCES colleges(code),
  event_type TEXT NOT NULL CHECK (event_type IN ('session_start', 'referral_opened', 'offline_step_completed', 'feeling_recorded', 'urgent_triggered', 'topic_selected')),
  topic TEXT,
  feeling TEXT,
  user_bucket_hash TEXT NOT NULL, -- salted daily/cohort hash for >=10 distinct user threshold check
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Deletion audit record (contains no PII or chat content)
CREATE TABLE IF NOT EXISTS deletion_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  college_code TEXT NOT NULL,
  deleted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
