CREATE TABLE transfers(
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request TEXT NOT NULL, occurred INTEGER NOT NULL,
  cents INTEGER NOT NULL CHECK(cents <> 0 AND abs(cents) <= 350000),
  UNIQUE(user_id,request)
) STRICT;
CREATE INDEX transfer_history ON transfers(user_id,id);
