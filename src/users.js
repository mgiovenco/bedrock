// User accounts, sign-in, preferences and activity share one SQLite connection.
import { transaction } from './database.js'
import {
  Failure, currentUser, digest, hashPassword, insertSession, removeAllSessions,
  removeSession, sessionCount, token, validPassword, verify,
} from './security.js'

// Expect an already hashed password. New users default to the ordinary role.
export function createUser(db, email, password, role = 'user') {
  // Keep account creation and its audit entry together.
  return transaction(db, () => {
    // Save the result so we can inspect the number of affected rows.
    const result = db
      .prepare('INSERT OR IGNORE INTO users(email,password,role) VALUES(?,?,?)')
      .run(email, password, role)
    // Record the new row ID only when an account was actually inserted.
    if (result.changes) {
      audit(db, result.lastInsertRowid, 'account.created')
    }
    // The admin command uses this count to detect duplicate accounts.
    return result.changes
  })
}

// Only the digest is stored. The controller sends the original token to the browser.
export async function startSession(db, email, pass) {
  // Retrieve the saved credential for this email.
  const row = db.prepare('SELECT id,password FROM users WHERE email=?').get(email)
  // Wait for password verification even when no account matched.
  if (!(await verify(pass, row?.password))) {
    // Record failure without assigning it to an authenticated user.
    audit(db, null, 'login.failed')
    return null
  }

  // The password could have changed while the asynchronous check ran.
  if (credentials(db, row.id)?.password !== row.password) {
    throw new Failure(401)
  }
  const fresh = token()
  // Commit the session and its audit event as a single change.
  transaction(db, () => {
    insertSession(db, digest(fresh), row.id, Date.now())
    audit(db, row.id, 'login.success')
  })
  return fresh
}

// Keep the logout event and session deletion in the same transaction.
export function endSession(db, id, raw) {
  transaction(db, () => {
    removeSession(db, digest(raw))
    audit(db, id, 'logout')
  })
}

// The server checks for an administrator before printing first-run instructions.
export function hasAdmin(db) {
  return Boolean(db.prepare("SELECT 1 FROM users WHERE role='admin'").get())
}

// Read the stored password record for the current account.
function credentials(db, id) {
  return db.prepare('SELECT password FROM users WHERE id=?').get(id)
}

// Only offer the opposite theme in the settings form.
export function preferences(db, user) {
  return {
    email: user.email,
    count: sessionCount(db, user.id),
    nextTheme: user.theme === 'light' ? 'dark' : 'light',
  }
}

export function setTheme(db, id, theme) {
  if (!['dark', 'light'].includes(theme)) {
    throw new Failure(400)
  }
  db.prepare('UPDATE users SET theme=? WHERE id=?').run(theme, id)
}

// Verify both the credentials and session before replacing a password.
export async function changePassword(db, user, raw, form) {
  // Reject the form if any of the next three conditions holds.
  if (
    // The replacement fails the length rules.
    !validPassword(form.password || '') ||
    // The current password is missing.
    !form.current ||
    // The proposed password is identical.
    form.password === form.current
  ) {
    // Ask the user to correct the form.
    throw new Failure(400)
  }
  // Look up the current credential by session owner.
  const row = credentials(db, user.id)
  // Require proof of the old password.
  if (!(await verify(form.current, row.password))) {
    throw new Failure(403)
  }
  // Derive the replacement record before opening a write transaction.
  const next = await hashPassword(form.password)
  // Recheck the session after the asynchronous password work.
  if (!currentUser(db, raw)) {
    throw new Failure(401)
  }
  endAll(db, user, next)
}

// Never commit a password change without also invalidating all previous sessions.
export function endAll(db, user, next) {
  transaction(db, () => {
    if (next) {
      db.prepare('UPDATE users SET password=? WHERE id=?').run(next, user.id)
    }
    removeAllSessions(db, user.id)
    audit(db, user.id, next ? 'password.changed' : 'sessions.revoked')
  })
}

// Record an account event. The ID can be null for an unknown visitor.
export function audit(db, id, event) {
  // Bind the timestamp, actor and event name as SQL values.
  db.prepare('INSERT INTO audit(occurred,actor,event) VALUES(?,?,?)').run(Date.now(), id, event)
}

// A left join keeps anonymous sign-in failures in the results.
function recentEvents(db) {
  return db
    .prepare(
      'SELECT occurred,email,event FROM audit LEFT JOIN users ON users.id=actor ORDER BY audit.id DESC LIMIT 50',
    )
    .all()
}

// Expose only the three values displayed in the activity table.
export function activityHistory(db) {
  return recentEvents(db).map((row) => ({
    date: new Date(row.occurred).toISOString(),
    email: row.email ?? 'Anonymous',
    event: row.event,
  }))
}
