import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { isIP } from 'node:net'
import { audit, createUser, transaction } from './store.js'
import {
  cookie,
  setCookie,
  Failure,
  hashPassword,
  verify,
  readForm,
  validEmail,
  validPassword,
  digest,
  token,
  idle,
  lifetime,
  headers,
  limiter,
} from './security.js'
import { login, workspace } from './views.js'
import { transfer } from './bank.js'

const assets = new Map(
  [
    ['/style.css', 'text/css'],
    ['/ui.js', 'text/javascript'],
  ].map(([path, type]) => [
    path,
    { type, data: readFileSync(new URL('../public' + path, import.meta.url)) },
  ]),
)
const pages = ['/dashboard', '/settings', '/admin']
const writes = ['/transfer', '/logout', '/revoke', '/theme', '/password']

function send(res, status, body, type = 'text/plain') {
  res.writeHead(status, { 'Content-Type': type + '; charset=utf-8' })
  res.end(body)
}

function redirect(res, url) {
  res.writeHead(303, { Location: url })
  res.end()
}

export function app(db, cfg) {
  const sid = 'bedrock-sid',
    guest = 'bedrock-guest'
  const limit = limiter()
  const cleanup = db.prepare('DELETE FROM sessions WHERE seen<=? OR created<=?')
  let lastSweep = 0

  function session(raw) {
    if (!raw) return
    const now = Date.now()
    return db
      .prepare(
        `SELECT users.id,email,role,theme FROM sessions JOIN users ON users.id=user_id
      WHERE digest=? AND seen>? AND created>?`,
      )
      .get(digest(raw), now - idle, now - lifetime)
  }

  async function handle(req, res) {
    headers(res)
    if (req.headers.host !== new URL(cfg.origin).host) throw new Failure(400)
    const ip = req.socket.remoteAddress
    if (!isIP(ip)) throw new Failure(400)
    limit('ip:' + ip, 240, 60000)
    if (!req.url.startsWith('/') || req.url.startsWith('//')) throw new Failure(400)
    const path = req.url.split('?')[0]
    const post = req.method === 'POST'
    if (!post && req.method !== 'GET') throw new Failure(405)
    if (!post && assets.has(path)) {
      const { type, data } = assets.get(path)
      return send(res, 200, data, type)
    }

    // Only explicitly listed routes are reachable.
    const publicForm = path === '/login' || (cfg.register && path === '/register')
    if (!publicForm && !(post ? writes.includes(path) : [...pages, '/'].includes(path)))
      throw new Failure(404)
    const now = Date.now()
    if (now - lastSweep >= 60000) {
      cleanup.run(now - idle, now - lifetime)
      lastSweep = now
    }
    const raw = cookie(req, sid)
    const form = post ? await readForm(req, cfg.origin) : null
    const user = session(raw)
    if (path === '/') return redirect(res, user ? '/dashboard' : '/login')

    // Login and registration use a temporary guest cookie.
    if (publicForm) {
      if (user) return redirect(res, '/dashboard')
      const reg = path === '/register'
      const nonce = cookie(req, guest) || token()
      if (!post) {
        setCookie(res, guest, nonce, 900)
        return send(res, 200, login(nonce, reg, cfg.register), 'text/html')
      }
      if (form.csrf !== nonce) throw new Failure(403)
      limit('auth:' + ip, 12, 60000)
      const email = (form.email || '').trim().toLowerCase(),
        pass = form.password || ''
      if (!validEmail(email) || !validPassword(pass)) throw new Failure(400)
      limit('account:' + digest(email), 8, 300000)
      if (reg) {
        createUser(db, email, await hashPassword(pass))
        return redirect(res, '/login')
      }
      const row = db.prepare('SELECT id,password FROM users WHERE email=?').get(email)
      if (!(await verify(pass, row?.password))) {
        audit(db, null, 'login.failed')
        return send(
          res,
          401,
          login(nonce, false, cfg.register, 'Check your email and password.'),
          'text/html',
        )
      }
      // The password may have changed while verification was running.
      if (
        !db.prepare('SELECT 1 FROM users WHERE id=? AND password=?').get(row.id, row.password)
      )
        throw new Failure(401)
      const fresh = token(),
        when = Date.now()
      transaction(db, () => {
        db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(
          digest(fresh),
          row.id,
          when,
          when,
        )
        audit(db, row.id, 'login.success')
      })
      setCookie(res, sid, fresh, lifetime / 1000)
      setCookie(res, guest, '', 0)
      return redirect(res, '/dashboard')
    }

    // All remaining routes require a signed-in user.
    if (!user) {
      if (post) throw new Failure(401)
      return redirect(res, '/login')
    }
    limit('user:' + user.id, 180, 60000)
    if (path === '/admin' && user.role !== 'admin') throw new Failure(403)
    const csrf = digest('csrf:' + raw)
    if (post && form.csrf !== csrf) throw new Failure(403)
    db.prepare('UPDATE sessions SET seen=? WHERE digest=?').run(Date.now(), digest(raw))
    if (!post) return send(res, 200, workspace(db, user, csrf, path), 'text/html')

    // Only authenticated form submissions reach this point.
    if (path === '/transfer') {
      const error = transfer(db, user.id, form)
      if (error)
        return send(res, 400, workspace(db, user, csrf, '/dashboard', error), 'text/html')
      return redirect(res, '/dashboard')
    }

    if (path === '/theme') {
      if (!['dark', 'light'].includes(form.theme)) throw new Failure(400)
      db.prepare('UPDATE users SET theme=? WHERE id=?').run(form.theme, user.id)
      return redirect(res, '/settings')
    }
    if (!['/password', '/logout', '/revoke'].includes(path)) throw new Failure(404)
    let next

    if (path === '/password') {
      limit('change:' + user.id, 5, 300000)
      if (
        !validPassword(form.password || '') ||
        !form.current ||
        form.password === form.current
      )
        throw new Failure(400)
      const row = db.prepare('SELECT password FROM users WHERE id=?').get(user.id)
      if (!(await verify(form.current, row.password))) throw new Failure(403)
      next = await hashPassword(form.password)
      if (!session(raw)) throw new Failure(401)
    }
    transaction(db, () => {
      if (next) db.prepare('UPDATE users SET password=? WHERE id=?').run(next, user.id)
      if (path === '/logout') db.prepare('DELETE FROM sessions WHERE digest=?').run(digest(raw))
      else db.prepare('DELETE FROM sessions WHERE user_id=?').run(user.id)
      audit(
        db,
        user.id,
        next ? 'password.changed' : path === '/logout' ? 'logout' : 'sessions.revoked',
      )
    })
    setCookie(res, sid, '', 0)
    redirect(res, '/login')
  }
  return createServer(
    { requestTimeout: 15000, headersTimeout: 10000, maxHeaderSize: 16384 },
    (req, res) => {
      handle(req, res).catch((err) => {
        const status = err instanceof Failure ? err.status : 500
        if (status === 500) console.error('Request failed', err.code || err.name)
        if (!res.headersSent)
          send(
            res,
            status,
            {
              400: 'Check your input and try again.',
              401: 'Sign in again.',
              403: 'Access denied. Refresh the page and try again.',
              404: 'Not found.',
              405: 'Method not allowed.',
              413: 'Request too large.',
              415: 'Form encoding required.',
              429: 'Too many requests. Try again later.',
              503: 'Busy. Try again shortly.',
            }[status] || 'Internal error.',
          )
        else res.destroy()
      })
    },
  )
}
