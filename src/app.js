// Load the built-in HTTP server.
import { createServer } from 'node:http'
// Read the two public assets once at startup.
import { readFileSync } from 'node:fs'
// Check the format of the socket address.
import { isIP } from 'node:net'
// Reuse the database helpers for account writes and event history.
import { audit, createUser, transaction } from './store.js'
// Import the request and security helpers used below.
import {
  // Read a named token from the request.
  cookie,
  // Add or clear a cookie on the response.
  setCookie,
  // Represent a known HTTP error.
  Failure,
  // Prepare a password for storage.
  hashPassword,
  // Compare a submitted password with the saved record.
  verify,
  // Decode a bounded form submission.
  readForm,
  // Check email syntax.
  validEmail,
  // Check password length.
  validPassword,
  // Hash a token for lookup.
  digest,
  // Create a random secret.
  token,
  // Maximum gap between requests.
  idle,
  // Maximum time since sign-in.
  lifetime,
  // Apply the response security policy.
  headers,
  // Build counters for request limits.
  limiter,
// All these helpers live in the local security module.
} from './security.js'
// Render public forms and signed-in pages.
import { login, workspace } from './views.js'
// Delegate balance checks and money movement to the banking module.
import { transfer } from './bank.js'

// Build a lookup table keyed by public URL.
const assets = new Map(
  // Start with the only files a visitor may fetch directly.
  [
    // Serve the stylesheet with its CSS media type.
    ['/style.css', 'text/css'],
    // Serve the browser script as JavaScript.
    ['/ui.js', 'text/javascript'],
  // Convert each pair into a Map entry.
  ].map(([path, type]) => [
    // Use the URL as the key.
    path,
    // Read bytes relative to this module and remember how to serve them.
    { type, data: readFileSync(new URL('../public' + path, import.meta.url)) },
  ]),
)
// Signed-in GET requests can display these pages.
const pages = ['/dashboard', '/settings', '/admin']
// These paths accept changes through POST.
const writes = ['/transfer', '/logout', '/revoke', '/theme', '/password']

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

// Build one server that shares these settings and this database.
export function app(db, cfg) {
  // Name the signed-in session cookie.
  const sid = 'bedrock-sid',
    // Use a separate cookie before login.
    guest = 'bedrock-guest'
  // Share the counters across requests to this server.
  const limit = limiter()
  // Prepare a reusable query to remove idle or expired sessions.
  const cleanup = db.prepare('DELETE FROM sessions WHERE seen<=? OR created<=?')
  // Allow cleanup on the first request.
  let lastSweep = 0

  // Resolve a browser token to the account it represents.
  function session(raw) {
    // Avoid a database query when there is no cookie.
    if (!raw) {
      return
    }
    // Take one timestamp for both expiry checks.
    const now = Date.now()
    // Return the result of the following query.
    return db
      // Prepare SQL with placeholders for three values.
      .prepare(
        // Join the session with its account and check both time limits.
        `SELECT users.id,email,role,theme FROM sessions JOIN users ON users.id=user_id
      WHERE digest=? AND seen>? AND created>?`,
      )
      // Bind the token digest, idle cutoff and absolute cutoff. No row means signed out.
      .get(digest(raw), now - idle, now - lifetime)
  }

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
    // Handle the two public files before the page routes.
    if (!post && assets.has(path)) {
      // Look up cached bytes and media type.
      const { type, data } = assets.get(path)
      // Return the asset without running the account logic.
      return send(res, 200, data, type)
    }

    // Only explicitly listed routes are reachable.
    // Registration is public only when the local setting enables it.
    const publicForm = path === '/login' || (cfg.register && path === '/register')
    // Check the route list for this particular method.
    if (!publicForm && !(post ? writes.includes(path) : [...pages, '/'].includes(path))) {
      // Report an unknown route without reading a file from disk.
      throw new Failure(404)
    }
    // Use the server clock for session cleanup.
    const now = Date.now()
    // Sweep at most once per minute.
    if (now - lastSweep >= 60000) {
      // Delete sessions older than either cutoff.
      cleanup.run(now - idle, now - lifetime)
      // Remember when the sweep ran.
      lastSweep = now
    }
    // Read the session token if present.
    const raw = cookie(req, sid)
    // Wait for a complete form only on POST requests.
    const form = post ? await readForm(req, cfg.origin) : null
    // Check the session after waiting for the request body.
    const user = session(raw)
    // Choose the home page based on the current session.
    if (path === '/') {
      return redirect(res, user ? '/dashboard' : '/login')
    }

    // Login and registration use a temporary guest cookie.
    // Handle login and sign-up separately from private routes.
    if (publicForm) {
      // An existing user can go directly to their accounts.
      if (user) {
        return redirect(res, '/dashboard')
      }
      // Choose which of the two forms to display or process.
      const reg = path === '/register'
      // Reuse a guest token across tabs or generate one on first visit.
      const nonce = cookie(req, guest) || token()
      // A GET asks to see the form.
      if (!post) {
        // Keep the guest token in the browser for 15 minutes.
        setCookie(res, guest, nonce, 900)
        // Put the matching token into the rendered form.
        return send(res, 200, login(nonce, reg, cfg.register), 'text/html')
      }
      // Reject a submission whose hidden token differs from the guest cookie.
      if (form.csrf !== nonce) {
        throw new Failure(403)
      }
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
      // Retrieve the saved credential for this email.
      const row = db.prepare('SELECT id,password FROM users WHERE email=?').get(email)
      // Wait for password verification even when no account matched.
      if (!(await verify(pass, row?.password))) {
        // Record failure without assigning it to an authenticated user.
        audit(db, null, 'login.failed')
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
      // The password may have changed while verification was running.
      // Verify the account is still valid before opening a session.
      if (
        // Require the same user ID and password record that were just checked.
        !db.prepare('SELECT 1 FROM users WHERE id=? AND password=?').get(row.id, row.password)
      ) {
        // Stop if either changed.
        throw new Failure(401)
      }
      // Generate a fresh token instead of reusing the guest cookie.
      const fresh = token(),
        // Use one time for the start and first activity.
        when = Date.now()
      // Create the session and login event together.
      transaction(db, () => {
        // Supply values in the order defined in schema.sql.
        db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(
          // Store only the token digest in SQLite.
          digest(fresh),
          // Associate this browser with the verified account.
          row.id,
          // Set the creation time.
          when,
          // Initialize the last-seen time.
          when,
        )
        // Record a successful sign-in.
        audit(db, row.id, 'login.success')
      })
      // Give the browser the raw token and convert milliseconds to cookie seconds.
      setCookie(res, sid, fresh, lifetime / 1000)
      // Expire the temporary guest cookie.
      setCookie(res, guest, '', 0)
      // Fetch the account dashboard with the new session.
      return redirect(res, '/dashboard')
    }

    // All remaining routes require a signed-in user.
    // Handle a missing or expired session.
    if (!user) {
      // Reject a write that no longer has an authenticated owner.
      if (post) {
        throw new Failure(401)
      }
      // Send a visitor requesting a page to sign in.
      return redirect(res, '/login')
    }
    // Limit authenticated requests per account.
    limit('user:' + user.id, 180, 60000)
    // Only administrators can view the audit page.
    if (path === '/admin' && user.role !== 'admin') {
      throw new Failure(403)
    }
    // Derive a form token tied to this session.
    const csrf = digest('csrf:' + raw)
    // Require a matching token before processing any change.
    if (post && form.csrf !== csrf) {
      throw new Failure(403)
    }
    // Refresh the idle timer while preserving the original login time.
    db.prepare('UPDATE sessions SET seen=? WHERE digest=?').run(Date.now(), digest(raw))
    // A GET can now return the authorized page.
    if (!post) {
      return send(res, 200, workspace(db, user, csrf, path), 'text/html')
    }

    // Only authenticated form submissions reach this point.
    // Handle the money movement form.
    if (path === '/transfer') {
      // Take the owner from the verified session, never from a hidden input.
      const error = transfer(db, user.id, form)
      // A validation message means no money moved.
      if (error) {
        // Show that message on the accounts page with a fresh form.
        return send(res, 400, workspace(db, user, csrf, '/dashboard', error), 'text/html')
      }
      // Reload balances after a successful or repeated transfer.
      return redirect(res, '/dashboard')
    }

    // Handle the color preference form.
    if (path === '/theme') {
      // Accept only themes supported by the stylesheet.
      if (!['dark', 'light'].includes(form.theme)) {
        throw new Failure(400)
      }
      // Save the preference for the current user.
      db.prepare('UPDATE users SET theme=? WHERE id=?').run(form.theme, user.id)
      // Render the settings page with the chosen colors.
      return redirect(res, '/settings')
    }
    // Only these actions should reach the session cleanup code.
    if (!['/password', '/logout', '/revoke'].includes(path)) {
      throw new Failure(404)
    }
    // Hold a replacement password hash only if the password changes.
    let next

    // Require extra checks before changing a password.
    if (path === '/password') {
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
      const row = db.prepare('SELECT password FROM users WHERE id=?').get(user.id)
      // Require proof of the old password.
      if (!(await verify(form.current, row.password))) {
        throw new Failure(403)
      }
      // Derive the replacement record before opening a write transaction.
      next = await hashPassword(form.password)
      // Recheck the session after the asynchronous password work.
      if (!session(raw)) {
        throw new Failure(401)
      }
    }
    // Apply credential changes, session removal and the audit event together.
    transaction(db, () => {
      // Update the stored credential only for a password change.
      if (next) {
        db.prepare('UPDATE users SET password=? WHERE id=?').run(next, user.id)
      }
      // Ordinary logout removes only the current browser's session.
      if (path === '/logout') {
        db.prepare('DELETE FROM sessions WHERE digest=?').run(digest(raw))
      } else {
        // A password change or global sign-out removes every session for this account.
        db.prepare('DELETE FROM sessions WHERE user_id=?').run(user.id)
      }
      // Record the action that ended the session.
      audit(
        // Use the same database transaction.
        db,
        // Attach the signed-in account as actor.
        user.id,
        // Choose the event name according to the requested action.
        next ? 'password.changed' : path === '/logout' ? 'logout' : 'sessions.revoked',
      )
    })
    // Expire the browser cookie as well as removing database access.
    setCookie(res, sid, '', 0)
    // Show a fresh sign-in page.
    redirect(res, '/login')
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
