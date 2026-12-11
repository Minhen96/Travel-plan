-- One row per synced item: doc = tripPrep2 / tripInfo2 / tripStopNotes, field = see lib/syncShape.ts
CREATE TABLE IF NOT EXISTS items (
  doc TEXT NOT NULL,
  field TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (doc, field)
);
-- ver goes up on every write, so phones can ask "anything new?" cheaply
CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v INTEGER NOT NULL);
INSERT OR IGNORE INTO meta (k, v) VALUES ('ver', 0);
