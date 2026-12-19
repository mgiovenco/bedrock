// Load the built-in HTTP server.
import { createServer } from 'node:http'
// Read the public stylesheet once at startup.
import { readFileSync } from 'node:fs'
// Check the format of the socket address.
import { isIP } from 'node:net'
import { routes } from './routes.js'
import { send, redirect, readForm, headers, Failure } from './http.js'
import { expire, touch } from './authentication/sessionRepository.js'
import { cookie, sid, currentUser, idle, lifetime, digest } from './security/sessions.js'
import { formToken, checkForm } from './security/csrf.js'
import { limiter } from './security/rateLimiter.js'

// Read the only public file once. No request can choose a path on disk.
const stylesheet = readFileSync(new URL('../public/style.css', import.meta.url))

// Every private route goes through these same checks before its controller runs.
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
export function app(db, cfg) {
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
    const context = { req, res, db, cfg, path, ip, limit, raw, form, user }

    // Guest form checks live with login and registration in authController.
    if (route.access !== 'public' && route.access !== 'registration') {
      if (!user && !post) {
        return redirect(res, '/login')
      }
      authorize(context, route.access)
    }

    // Return the promise so errors from async controllers reach the shared handler.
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
