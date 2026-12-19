import { transaction } from '../database/database.js'
import { audit } from './auditModel.js'

// Expect an already hashed password. New users default to the ordinary role.
export function createUser(db, email, password, role = 'user') {
  // Keep account creation and its audit entry together.
  return transaction(db, () => {
    // Save the result so we can inspect the number of affected rows.
    const result = db
      // Ignore a conflicting email instead of replacing the existing account.
      .prepare('INSERT OR IGNORE INTO users(email,password,role) VALUES(?,?,?)')
      // Supply the three values separately from the SQL text.
      .run(email, password, role)
    // Record the new row ID only when an account was actually inserted.
    if (result.changes) {
      audit(db, result.lastInsertRowid, 'account.created')
    }
    // The admin command uses this count to detect duplicate accounts.
    return result.changes
  })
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

// Only the owner from the session can be the target of these updates.
export function changePassword(db, id, hash) {
  db.prepare('UPDATE users SET password=? WHERE id=?').run(hash, id)
}

export function saveTheme(db, id, theme) {
  db.prepare('UPDATE users SET theme=? WHERE id=?').run(theme, id)
}
