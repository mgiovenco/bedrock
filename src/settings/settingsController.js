import { redirect } from '../http.js'
import { setCookie, sid } from '../security/sessions.js'
import { showPage } from '../rendering/page.js'
import * as service from './settingsService.js'

// Display the current preferences and number of browser sessions.
export function settings(context) {
  return showPage(context, 'settings', service.preferences(context.db, context.user))
}

// Let the service validate the requested theme before redirecting.
export function theme({ db, user, form, res }) {
  service.setTheme(db, user.id, form.theme)
  return redirect(res, '/settings')
}

// Both a password change and global sign-out clear the local cookie.
function signedOut(res) {
  setCookie(res, sid, '', 0)
  return redirect(res, '/login')
}

export async function password({ db, user, raw, form, limit, res }) {
  limit('change:' + user.id, 5, 300000)
  await service.changePassword(db, user, raw, form)
  return signedOut(res)
}

export function revoke({ db, user, res }) {
  service.endAll(db, user)
  return signedOut(res)
}
