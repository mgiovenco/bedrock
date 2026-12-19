// Load the built-in HTTP server.
import { createServer } from 'node:http'
// Read the public stylesheet once at startup.
import { readFileSync } from 'node:fs'
// Check the format of the socket address.
import { isIP } from 'node:net'
import { randomBytes } from 'node:crypto'
import { render } from './templates.js'
import { createRateReader, balances, recentTransfers, transfer } from './banking.js'
import {
  createUser, startSession, endSession, preferences, setTheme,
  changePassword, endAll, activityHistory,
} from './users.js'
import {
  Failure, checkForm, cookie, currentUser, digest, expire, formToken, guest,
  hashPassword, headers, idle, lifetime, limiter, readForm, setCookie, sid,
  token, touch, validEmail, validPassword,
} from './security.js'

// Start here to find the handler for a browser request. Functions below use the same names.
// Registration can be switched off independently of login.
const routes = {
  'GET /': { access: 'public', handle: home },
  'GET /login': { access: 'public', handle: credentials },
  'POST /login': { access: 'public', handle: credentials },
  'GET /register': { access: 'registration', handle: credentials },
  'POST /register': { access: 'registration', handle: credentials },

  'GET /dashboard': { access: 'user', handle: dashboard },
  'POST /transfer': { access: 'user', handle: moveMoney },

  'GET /settings': { access: 'user', handle: settings },
  'POST /theme': { access: 'user', handle: theme },
  'POST /password': { access: 'user', handle: password },
  'POST /revoke': { access: 'user', handle: revoke },
  'POST /logout': { access: 'user', handle: logout },

  'GET /admin': { access: 'admin', handle: activity },
}

// Read the only public file once. No request can choose a path on disk.
const stylesheet = readFileSync(new URL('../public/style.css', import.meta.url))

// Every private route goes through these same checks before its handler runs.
function authorize(context, access) {
  const { db, user, limit, raw, form } = context
  if (!user) {
    throw new Failure(401)
  }
  limit('user:' + user.id, 180, 60000)
  if (access !== 'user' && !(access === 'admin' && user.role === 'admin')) {
    throw new Failure(403)
  }

  // Check the form before updating the session or processing a change.
  context.csrf = formToken(raw)
  if (form) {
    checkForm(form, context.csrf)
  }
  touch(db, digest(raw))
}

// Each running server keeps its own rate counters and session cleanup clock.
export function app(db, cfg, fetchRateData = globalThis.fetch) {
  const readRate = createRateReader(fetchRateData)
  const limit = limiter()
  let lastSweep = 0

  // Handle one browser request asynchronously.
  async function handle(req, res) {
    // Set headers even for an error response.
    headers(res)
    // Require the expected local hostname and port.
    if (req.headers.host !== new URL(cfg.origin).host) {
      throw new Failure(400)
    }
    // Use the network peer reported by Node.
    const ip = req.socket.remoteAddress
    // Reject a missing or invalid address.
    if (!isIP(ip)) {
      throw new Failure(400)
    }
    // Allow 240 requests per address in a one-minute window.
    limit('ip:' + ip, 240, 60000)
    // Require a local path beginning with a single slash.
    if (!req.url.startsWith('/') || req.url.startsWith('//')) {
      throw new Failure(400)
    }
    // Ignore the query string when matching a route.
    const path = req.url.split('?')[0]
    // Remember whether a form was submitted.
    const post = req.method === 'POST'
    // Reject methods other than GET and POST.
    if (!post && req.method !== 'GET') {
      throw new Failure(405)
    }
    // Serve CSS directly. All pages are rendered on the server.
    if (!post && path === '/style.css') {
      return send(res, 200, stylesheet, 'text/css')
    }

    // Match both method and path so a GET cannot trigger a write.
    const route = routes[req.method + ' ' + path]
    if (!route || (route.access === 'registration' && !cfg.register)) {
      throw new Failure(404)
    }

    // Periodic cleanup saves space. The session lookup always checks expiry too.
    const now = Date.now()
    if (now - lastSweep >= 60000) {
      expire(db, now - idle, now - lifetime)
      lastSweep = now
    }

    // Read the identity only after the request body has finished arriving.
    const raw = cookie(req, sid)
    const form = post ? await readForm(req, cfg.origin) : null
    const user = currentUser(db, raw)
    const context = { readRate, req, res, db, cfg, path, ip, limit, raw, form, user }

    // Guest form checks live with login and registration in credentials().
    if (route.access !== 'public' && route.access !== 'registration') {
      if (!user && !post) {
        return redirect(res, '/login')
      }
      authorize(context, route.access)
    }

    // Return the promise so errors from async handlers reach the shared handler.
    return route.handle(context)
  }

  // Return a configured HTTP server to server.js.
  return createServer(
    // Bound request time, header time and header bytes.
    { requestTimeout: 15000, headersTimeout: 10000, maxHeaderSize: 16384 },
    // Node calls this function for each request.
    (req, res) => {
      // Handle rejected promises from the asynchronous handler.
      handle(req, res).catch((err) => {
        // Keep expected status codes and treat unexpected errors as internal failures.
        const status = err instanceof Failure ? err.status : 500
        // Log a short diagnostic without printing the submitted form.
        if (status === 500) {
          console.error('Request failed', err.code || err.name)
        }
        // Only start an error response if no headers have gone out.
        if (!res.headersSent) {
          // Send a plain-text error with a safe message.
          send(
            // Use the current response.
            res,
            // Preserve the status chosen above.
            status,
            // Look up a public explanation by HTTP status.
            {
              // Invalid data or malformed request.
              400: 'Check your input and try again.',
              // Missing or expired authentication.
              401: 'Sign in again.',
              // Denied permission or failed form check.
              403: 'Access denied. Refresh the page and try again.',
              // No route matched.
              404: 'Not found.',
              // Unsupported HTTP method.
              405: 'Method not allowed.',
              // Form exceeded the byte limit.
              413: 'Request too large.',
              // Unsupported request content type.
              415: 'Form encoding required.',
              // A request counter exceeded its limit.
              429: 'Too many requests. Try again later.',
              // Password workers are busy.
              503: 'Busy. Try again shortly.',
            // Fall back to a generic message without exposing internal errors.
            }[status] || 'Internal error.',
          )
        } else {
          // Close an incomplete response if its headers are already on the wire.
          res.destroy()
        }
      })
    },
  )
}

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
function home({ res, user }) {
  return redirect(res, user ? '/dashboard' : '/login')
}

// GET displays the form. POST checks the guest token before using the credentials.
async function credentials({ db, cfg, req, res, ip, limit, user, path, form }) {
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
function logout({ db, user, raw, res }) {
  endSession(db, user.id, raw)
  setCookie(res, sid, '', 0)
  return redirect(res, '/login')
}

// Keep calculations in cents and format dollars only for display.
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const money = (cents) => dollars.format(cents / 100)

// GET /dashboard reads a filter from the URL without moving money.
function dashboard(context) {
  const params = new URLSearchParams(context.req.url.split('?').slice(1).join('?'))
  const search = params.get('search')
  if (search && search.length > 64) {
    throw new Failure(400)
  }
  return showAccounts(context, { search })
}

// POST /transfer uses the owner from the session and redirects after success.
function moveMoney(context) {
  const { db, user, form, res } = context
  const error = transfer(db, user.id, form)
  if (error) {
    return showAccounts(context, { error })
  }
  return redirect(res, '/dashboard')
}

// Both paths use the same HTML, including rejected transfers.
async function showAccounts(context, { error, search }) {
  const fedRate = await context.readRate()
  const { db, user } = context
  // Compute balances from the whole ledger before limiting the displayed rows.
  const { checking, savings } = balances(db, user.id)
  const recent = recentTransfers(db, user.id)

  // An absent search means the user wants both transfer directions.
  const query = search?.trim().toLowerCase()
  const rows = recent
    .map((row) => ({
      direction: row.cents > 0 ? 'Checking → Savings' : 'Savings → Checking',
      date: new Date(row.occurred).toISOString().slice(0, 16).replace('T', ' '),
      amount: money(Math.abs(row.cents)),
    }))
    .filter((row) => !query || row.direction.toLowerCase().startsWith(query))

  // Distinguish an empty account from a search with no matching rows.
  let emptyMessage = ''
  if (!rows.length) {
    emptyMessage = recent.length ? 'No matching transfers.' : 'Your first transfer will appear here.'
  }

  return showPage(context, 'dashboard', {
    fedRate,
    checkingBalance: money(checking),
    savingsBalance: money(savings),
    totalBalance: money(checking + savings),
    // Each new form has its own ID so a retry cannot duplicate a transfer.
    request: randomBytes(16).toString('hex'),
    error: error ?? '',
    search: search ?? '',
    hasRows: rows.length > 0,
    rows,
    emptyMessage,
  }, error ? 400 : 200)
}

// Display the current preferences and number of browser sessions.
function settings(context) {
  return showPage(context, 'settings', preferences(context.db, context.user))
}

// Validate the requested theme before redirecting.
function theme({ db, user, form, res }) {
  setTheme(db, user.id, form.theme)
  return redirect(res, '/settings')
}

// Both a password change and global sign-out clear the local cookie.
function signedOut(res) {
  setCookie(res, sid, '', 0)
  return redirect(res, '/login')
}

async function password({ db, user, raw, form, limit, res }) {
  limit('change:' + user.id, 5, 300000)
  await changePassword(db, user, raw, form)
  return signedOut(res)
}

function revoke({ db, user, res }) {
  endAll(db, user)
  return signedOut(res)
}

// The route has already verified that the current user is an administrator.
function activity(context) {
  const events = activityHistory(context.db)
  return showPage(context, 'admin', { events })
}

// Build navigation from the same page names used to select the active title.
function showPage({ user, csrf, res }, page, data, status = 200) {
  const pages = { dashboard: 'Accounts', settings: 'Settings' }
  if (user.role === 'admin') {
    pages.admin = 'Admin'
  }
  const links = Object.entries(pages).map(([key, name]) => ({
    url: '/' + key,
    name,
    current: key === page ? 'page' : 'false',
  }))

  // Combine shared layout fields with the controller's page-specific values.
  const html = render(page, { title: pages[page], theme: user.theme, csrf, links, ...data })
  return send(res, status, html, 'text/html')
}

// Send plain text unless the caller supplies another content type.
function send(res, status, body, type = 'text/plain') {
  // Tell the browser the result code and how to decode the body.
  res.writeHead(status, { 'Content-Type': type + '; charset=utf-8' })
  // Write the body and finish the response.
  res.end(body)
}

// Send the browser to a different page.
function redirect(res, url) {
  // A 303 asks the browser to follow up with a GET, even after a POST.
  res.writeHead(303, { Location: url })
  // Finish the redirect without a page body.
  res.end()
}
