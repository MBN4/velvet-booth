export default [
  `CREATE TABLE IF NOT EXISTS hosts (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, pass TEXT NOT NULL, recovery TEXT NOT NULL, created BIGINT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, host TEXT NOT NULL REFERENCES hosts(id) ON DELETE CASCADE, expires BIGINT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS sessions_host ON sessions(host)`,
  `CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, host TEXT NOT NULL REFERENCES hosts(id) ON DELETE CASCADE, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, gallery BIGINT NOT NULL DEFAULT 0, keep BIGINT NOT NULL DEFAULT 30, created BIGINT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS events_host ON events(host)`,
  `CREATE TABLE IF NOT EXISTS booths (id TEXT PRIMARY KEY, event TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE, code TEXT UNIQUE, code_until BIGINT, token TEXT UNIQUE, seen BIGINT, created BIGINT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS booths_event ON booths(event)`,
  // id is the guest's private link. pub is what the shared gallery shows, so nobody can get from one to the other.
  `CREATE TABLE IF NOT EXISTS items (id TEXT PRIMARY KEY, pub TEXT NOT NULL UNIQUE, event TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE, type TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL DEFAULT '', bytes BIGINT NOT NULL, shown BIGINT NOT NULL DEFAULT 1, created BIGINT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS items_event ON items(event, created DESC)`,
  `CREATE TABLE IF NOT EXISTS tries (k TEXT PRIMARY KEY, n BIGINT NOT NULL, until BIGINT NOT NULL)`,
];
