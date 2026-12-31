-- Arcana MVP persistence schema (Neon PostgreSQL)
CREATE TABLE IF NOT EXISTS readings (
  id UUID PRIMARY KEY,
  owner_token_hash CHAR(64) NOT NULL,
  question TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL,
  cards JSONB NOT NULL,
  interpretation JSONB,
  ai_mode TEXT NOT NULL CHECK (ai_mode IN ('live', 'unconfigured', 'fallback')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS readings_owner_created_idx
  ON readings (owner_token_hash, created_at DESC);

CREATE TABLE IF NOT EXISTS followups (
  id UUID PRIMARY KEY,
  reading_id UUID NOT NULL REFERENCES readings(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS followups_reading_created_idx
  ON followups (reading_id, created_at ASC);
