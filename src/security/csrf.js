import { digest } from './sessions.js'
import { Failure } from '../http.js'

// A signed-in form carries a token tied to this particular session.
export function formToken(raw) {
  return digest('csrf:' + raw)
}

// Guest forms use the temporary guest cookie as the expected value instead.
export function checkForm(form, expected) {
  if (!expected || form.csrf !== expected) {
    throw new Failure(403)
  }
}
