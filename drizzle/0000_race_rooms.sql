CREATE TABLE race_rooms (
  code TEXT PRIMARY KEY,
  version INTEGER NOT NULL DEFAULT 1,
  data TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX race_rooms_expiry ON race_rooms(expires);
