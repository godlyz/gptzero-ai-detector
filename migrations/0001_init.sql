-- AI Detector: saved scans, public reports, contact messages, batch runs.
CREATE TABLE IF NOT EXISTS saved_scans (
  id TEXT PRIMARY KEY,
  owner_sub TEXT NOT NULL,
  overall INTEGER NOT NULL,
  word_count INTEGER NOT NULL,
  sentences TEXT NOT NULL,
  source_text TEXT,
  source_deleted_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS saved_scans_owner ON saved_scans(owner_sub, created_at DESC);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  scan_id TEXT NOT NULL REFERENCES saved_scans(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS batch_runs (
  id TEXT PRIMARY KEY,
  owner_sub TEXT NOT NULL,
  status TEXT NOT NULL,
  total INTEGER NOT NULL,
  results TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS batch_runs_owner ON batch_runs(owner_sub, created_at DESC);

CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT,
  email TEXT,
  subject TEXT,
  message TEXT NOT NULL,
  page TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  scope TEXT NOT NULL,
  key TEXT NOT NULL,
  owner_sub TEXT NOT NULL,
  response TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (scope, key, owner_sub)
);

CREATE TABLE IF NOT EXISTS rate_hits (
  bucket TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  hits INTEGER NOT NULL,
  PRIMARY KEY (bucket, window_start)
);
CREATE TABLE IF NOT EXISTS site_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '/',
  props TEXT NOT NULL DEFAULT '{}',
  sid TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS site_events_name ON site_events(name, created_at);
