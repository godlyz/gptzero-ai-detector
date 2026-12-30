-- Shipsite's event contract table. The legacy site_events rows stay untouched.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '/',
  props TEXT NOT NULL DEFAULT '{}',
  occurred_at TEXT NOT NULL,
  sid TEXT
);
CREATE INDEX IF NOT EXISTS shipsite_events_name ON shipsite_events(name, occurred_at);
