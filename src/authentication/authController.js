import { Failure, redirect, send } from '../http.js'
import { startSession, endSession, createUser } from './authService.js'
import { hashPassword, validEmail, validPassword } from '../security/passwords.js'
import { cookie, setCookie, token, digest, lifetime, sid, guest } from '../security/sessions.js'
import { checkForm } from '../security/csrf.js'
import { render } from '../rendering/templates.js'

// Sign-in and registration share a form with different labels and destinations.
function login(csrf, register, enabled, notice = '') {
  return render('login', {
    title: register ? 'Create account' : 'Sign in',
    theme: 'light',
    action: register ? '/register' : '/login',
    autocomplete: register ? 'new-password' : 'current-password',
    alternateUrl: register ? '/login' : '/register',
    alternateLabel: register ? 'Back to sign in' : 'Create account',
    register, enabled, notice, csrf,
  })
}

// Choose the home page based on the current session.
export function home({ res, user }) {
  return redirect(res, user ? '/dashboard' : '/login')
}

// GET displays the form. POST checks the guest token before using the credentials.
export async function credentials({ db, cfg, req, res, ip, limit, user, path, form }) {
  // An existing user can go directly to their accounts.
  if (user) {
    return redirect(res, '/dashboard')
  }
  // Choose which of the two forms to display or process.
  const reg = path === '/register'
  // Reuse a guest token across tabs or generate one on first visit.
  const nonce = cookie(req, guest) || token()
  // A GET asks to see the form.
  if (!form) {
    // Keep the guest token in the browser for 15 minutes.
    setCookie(res, guest, nonce, 900)
    // Put the matching token into the rendered form.
    return send(res, 200, login(nonce, reg, cfg.register), 'text/html')
  }
  checkForm(form, nonce)
  // Limit login and registration attempts per address.
  limit('auth:' + ip, 12, 60000)
  // Normalize the email just as the admin command does.
  const email = (form.email || '').trim().toLowerCase(),
    // Preserve password whitespace exactly.
    pass = form.password || ''
  // Reject malformed credentials before expensive password work.
  if (!validEmail(email) || !validPassword(pass)) {
    throw new Failure(400)
  }
  // Count attempts for the same address across clients using a digest of the email.
  limit('account:' + digest(email), 8, 300000)
  // Handle new accounts first.
  if (reg) {
    // Hash the password and create an ordinary user.
    createUser(db, email, await hashPassword(pass))
    // Let the visitor sign in after registering.
    return redirect(res, '/login')
  }

  // The service returns a new session token only after it verifies the password.
  const fresh = await startSession(db, email, pass)
  if (!fresh) {
    // Return the form again so the visitor can retry.
    return send(
      // Write to this request's response.
      res,
      // Report failed authentication.
      401,
      // Use the same message for unknown emails and wrong passwords.
      login(nonce, false, cfg.register, 'Check your email and password.'),
      // Tell the browser to display a page.
      'text/html',
    )
  }
  // Give the browser the raw token and convert milliseconds to cookie seconds.
  setCookie(res, sid, fresh, lifetime / 1000)
  // Expire the temporary guest cookie.
  setCookie(res, guest, '', 0)
  // Fetch the account dashboard with the new session.
  return redirect(res, '/dashboard')
}

// End just this browser's session.
export function logout({ db, user, raw, res }) {
  endSession(db, user.id, raw)
  setCookie(res, sid, '', 0)
  return redirect(res, '/login')
}
