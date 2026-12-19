-- Create the account table on first use and preserve it on later starts.
CREATE TABLE IF NOT EXISTS users(
  -- SQLite assigns a numeric identifier to each new user.
  id INTEGER PRIMARY KEY,
  -- Require a unique address for login.
  email TEXT UNIQUE NOT NULL,
  -- Store the versioned password hash and salt here.
  password TEXT NOT NULL,
  -- Allow only the two roles recognized by the server.
  role TEXT NOT NULL CHECK (role IN ('admin','user')),
  -- Start in light mode and restrict saved themes to the two CSS palettes.
  theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light','dark'))
-- Ask SQLite to enforce the declared column types.
) STRICT;

-- A user can have a separate session in each browser.
CREATE TABLE IF NOT EXISTS sessions(
  -- Look up sessions by the digest of the browser token.
  digest TEXT PRIMARY KEY,
  -- Deleting an account also removes its sessions.
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- The original login time sets the absolute expiry.
  created INTEGER NOT NULL,
  -- The latest authenticated activity sets the idle expiry.
  seen INTEGER NOT NULL
-- Enforce the session column types.
) STRICT;

-- Speed up finding or revoking all sessions for a user.
CREATE INDEX IF NOT EXISTS session_owner ON sessions(user_id);

-- Keep a history of account events for the admin page.
CREATE TABLE IF NOT EXISTS audit(
  -- Give each event a stable sequence number.
  id INTEGER PRIMARY KEY,
  -- Store the time as milliseconds since the Unix epoch.
  occurred INTEGER NOT NULL,
  -- A failed login can have no known account, so this reference is optional.
  actor INTEGER REFERENCES users(id),
  -- Require the event name displayed in the activity list.
  event TEXT NOT NULL
-- Enforce the audit column types.
) STRICT;

-- Positive cents move into savings. Negative cents move back into checking.
-- Keep one signed entry per completed transfer.
CREATE TABLE IF NOT EXISTS transfers(
  -- Use increasing IDs to show recent transfers first.
  id INTEGER PRIMARY KEY,
  -- Link the entry to its owner and remove it if the account is deleted.
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- Remember the identifier generated when the form was displayed.
  request TEXT NOT NULL,
  -- Save the time for the UTC history column.
  occurred INTEGER NOT NULL,
  -- Reject zero and magnitudes larger than the entire demo balance.
  cents INTEGER NOT NULL CHECK (cents <> 0 AND abs(cents) <= 350000),
  -- Prevent the same user from submitting a form twice.
  UNIQUE (user_id, request)
-- Enforce integer cents and the other declared types.
) STRICT;

-- Support recent-history queries that filter by owner and sort by entry ID.
CREATE INDEX IF NOT EXISTS transfer_history ON transfers(user_id, id);
