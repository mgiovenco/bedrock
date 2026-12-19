import { Failure, redirect } from '../http.js'
import { transaction } from '../database/database.js'
import * as users from '../models/userModel.js'
import * as sessions from '../models/sessionModel.js'
import { audit } from '../models/auditModel.js'
import { currentUser, setCookie, sid } from '../security/sessions.js'
import { validPassword, verify, hashPassword } from '../security/passwords.js'
import { showPage } from '../rendering/page.js'

// Show preferences and the number of sessions belonging to this user.
export function settings(context) {
  const { db, user } = context
  return showPage(context, 'settings', {
    email: user.email,
    count: sessions.count(db, user.id),
    nextTheme: user.theme === 'light' ? 'dark' : 'light',
  })
}

export function theme({ db, user, form, res }) {
  // Accept only themes supported by the stylesheet.
  if (!['dark', 'light'].includes(form.theme)) {
    throw new Failure(400)
  }
  // Save the preference for the current user.
  users.saveTheme(db, user.id, form.theme)
  // Render the settings page with the chosen colors.
  return redirect(res, '/settings')
}

// Verify both the current password and the still-active session before saving.
export async function password(context) {
  const { db, user, form, limit, raw } = context
  // Allow five attempts per user in five minutes.
  limit('change:' + user.id, 5, 300000)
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
  const row = users.credentials(db, user.id)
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
  return endAll(context, next)
}

export function revoke(context) {
  return endAll(context)
}

// Never commit a password change without also invalidating all previous sessions.
function endAll({ db, user, res }, next) {
  transaction(db, () => {
    if (next) {
      users.changePassword(db, user.id, next)
    }
    sessions.removeAll(db, user.id)
    audit(db, user.id, next ? 'password.changed' : 'sessions.revoked')
  })
  setCookie(res, sid, '', 0)
  return redirect(res, '/login')
}
