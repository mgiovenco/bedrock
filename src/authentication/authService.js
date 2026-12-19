import { transaction } from '../database/database.js'
import { Failure } from '../http.js'
import { digest, token } from '../security/sessions.js'
import { verify } from '../security/passwords.js'
import { audit } from '../admin/auditRepository.js'
import * as users from './userRepository.js'
import * as sessions from './sessionRepository.js'

// Expect an already hashed password. New users default to the ordinary role.
export function createUser(db, email, password, role = 'user') {
  // Keep account creation and its audit entry together.
  return transaction(db, () => {
    // Save the result so we can inspect the number of affected rows.
    const result = users.insert(db, email, password, role)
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
  const row = users.findByEmail(db, email)
  // Wait for password verification even when no account matched.
  if (!(await verify(pass, row?.password))) {
    // Record failure without assigning it to an authenticated user.
    audit(db, null, 'login.failed')
    return null
  }

  // The password could have changed while the asynchronous check ran.
  if (users.credentials(db, row.id)?.password !== row.password) {
    throw new Failure(401)
  }
  const fresh = token()
  // Commit the session and its audit event as a single change.
  transaction(db, () => {
    sessions.insert(db, digest(fresh), row.id, Date.now())
    audit(db, row.id, 'login.success')
  })
  return fresh
}

// Keep the logout event and session deletion in the same transaction.
export function endSession(db, id, raw) {
  transaction(db, () => {
    sessions.remove(db, digest(raw))
    audit(db, id, 'logout')
  })
}
