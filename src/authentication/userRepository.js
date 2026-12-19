// Return SQLite's write result so the service can tell whether this email was new.
export function insert(db, email, password, role) {
  return db
    .prepare('INSERT OR IGNORE INTO users(email,password,role) VALUES(?,?,?)')
    .run(email, password, role)
}

// Startup uses this check to decide whether to print first-run instructions.
export function hasAdmin(db) {
  return Boolean(db.prepare("SELECT 1 FROM users WHERE role='admin'").get())
}

// Login starts with an email address. Password changes already have an authenticated ID.
export function findByEmail(db, email) {
  return db.prepare('SELECT id,password FROM users WHERE email=?').get(email)
}

export function credentials(db, id) {
  return db.prepare('SELECT password FROM users WHERE id=?').get(id)
}
