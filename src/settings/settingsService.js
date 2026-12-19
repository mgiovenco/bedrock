import { Failure } from '../http.js'
import { transaction } from '../database/database.js'
import { credentials } from '../authentication/userRepository.js'
import * as sessions from '../authentication/sessionRepository.js'
import { audit } from '../admin/auditRepository.js'
import { currentUser } from '../security/sessions.js'
import { validPassword, verify, hashPassword } from '../security/passwords.js'
import * as preferencesStore from './settingsRepository.js'

// Only offer the opposite theme in the settings form.
export function preferences(db, user) {
  return {
    email: user.email,
    count: sessions.count(db, user.id),
    nextTheme: user.theme === 'light' ? 'dark' : 'light',
  }
}

export function setTheme(db, id, theme) {
  if (!['dark', 'light'].includes(theme)) {
    throw new Failure(400)
  }
  preferencesStore.saveTheme(db, id, theme)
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
      preferencesStore.changePassword(db, user.id, next)
    }
    sessions.removeAll(db, user.id)
    audit(db, user.id, next ? 'password.changed' : 'sessions.revoked')
  })
}
