CREATE TABLE users(
  id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin','user')),
  theme TEXT NOT NULL DEFAULT 'light' CHECK(theme IN ('light','dark'))
) STRICT;
CREATE TABLE sessions(
  digest TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created INTEGER NOT NULL, seen INTEGER NOT NULL
) STRICT;
CREATE INDEX session_owner ON sessions(user_id);
CREATE TABLE watchlist(
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  symbol TEXT NOT NULL, PRIMARY KEY(user_id,symbol)
) STRICT;
CREATE TABLE audit(
  id INTEGER PRIMARY KEY, occurred INTEGER NOT NULL, actor INTEGER REFERENCES users(id),
  event TEXT NOT NULL
) STRICT;
