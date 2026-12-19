CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','user')),
  theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light','dark'))
) STRICT;

CREATE TABLE IF NOT EXISTS sessions(
  digest TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created INTEGER NOT NULL,
  seen INTEGER NOT NULL
) STRICT;

CREATE INDEX IF NOT EXISTS session_owner ON sessions(user_id);

CREATE TABLE IF NOT EXISTS audit(
  id INTEGER PRIMARY KEY,
  occurred INTEGER NOT NULL,
  actor INTEGER REFERENCES users(id),
  event TEXT NOT NULL
) STRICT;

-- Positive cents move into savings. Negative cents move back into checking.
CREATE TABLE IF NOT EXISTS transfers(
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request TEXT NOT NULL,
  occurred INTEGER NOT NULL,
  cents INTEGER NOT NULL CHECK (cents <> 0 AND abs(cents) <= 350000),
  UNIQUE (user_id, request)
) STRICT;

CREATE INDEX IF NOT EXISTS transfer_history ON transfers(user_id, id);
