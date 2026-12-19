import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { config } from '../src/config.js'
import { openStore, createUser } from '../src/store.js'
import { app } from '../src/app.js'
import { digest, hashPassword, verify, limiter, idle, lifetime } from '../src/security.js'

const password = randomUUID()

async function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'bedrock-'))
  const db = openStore(dir)
  const cfg = { register: true }
  const server = app(db, cfg)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    await new Promise((done) => server.close(done))
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const origin = (cfg.origin = 'http://127.0.0.1:' + server.address().port)
  function client() {
    let csrf = '',
      cookie = ''
    async function request(path, data, extra = {}) {
      const headers = { cookie, origin, ...extra }
      const r = await fetch(origin + path, {
        redirect: 'manual',
        headers,
        ...(data ? { method: 'POST', body: new URLSearchParams({ csrf, ...data }) } : {}),
      })
      const html = await r.text()
      const fresh = r.headers.getSetCookie()[0]
      if (fresh) cookie = fresh.split(';')[0]
      csrf = html.match(/name="csrf" value="(\w+)"/)?.[1] ?? csrf
      return { html, status: r.status, headers: r.headers, cookie, csrf }
    }
    async function login(email, pass = password) {
      await request('/login')
      const r = await request('/login', { email, password: pass })
      assert.equal(r.status, 303)
      const page = await request('/dashboard')
      assert.equal(page.status, 200)
      return page
    }
    return { request, login }
  }
  return { dir, db, cfg, client }
}

test('configuration stays local and rate budgets are enforced', () => {
  assert.throws(() => config({ NODE_ENV: 'production' }))
  assert.equal(
    config({ PORT: '4040', ORIGIN: 'https://example.org' }).origin,
    'http://127.0.0.1:4040',
  )
  assert.throws(() => config({ PORT: '0' }))
  assert.equal(config({}).register, false)
  const limit = limiter()
  limit('a', 1, 60000)
  assert.throws(() => limit('a', 1, 60000), { status: 429 })
  limit('b', 1, 60000)
})

test('only approved assets, strict form origin, cookie flags and headers', async (t) => {
  const { client, cfg } = await setup(t)
  const { request } = client()
  cfg.register = false
  for (const path of [
    '/register',
    '/src/app.js',
    '/.env',
    '/data/bedrock.sqlite',
    '/vendor.js',
  ])
    assert.equal((await request(path)).status, 404)
  assert.equal((await request('/admin')).headers.get('location'), '/login')
  const r = await request('/login')
  const [pair, ...flags] = r.headers.get('set-cookie').split('; ')
  assert.match(pair, /^bedrock-guest=/)
  for (const flag of ['HttpOnly', 'SameSite=Strict', 'Path=/']) assert.ok(flags.includes(flag))
  assert.equal(r.headers.get('referrer-policy'), 'same-origin')
  assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/)
  assert.equal(r.headers.get('cache-control'), 'no-store')
  assert.equal((await request('/login', { csrf: 'bad' })).status, 403)
  assert.equal(
    (await request('/login', {}, { origin: 'https://elsewhere.invalid' })).status,
    403,
  )
  assert.equal((await request('/login', { payload: 'a'.repeat(8300) })).status, 413)
})

test('signup ignores requested roles, sessions rotate, records stay private', async (t) => {
  const { db, client } = await setup(t)
  const a = client(),
    b = client(),
    email = 'person@example.com'
  const guest = await a.request('/register')
  assert.equal((await a.request('/register', { email, password, role: 'admin' })).status, 303)
  const saved = db.prepare('SELECT * FROM users').get()
  assert.equal(saved.role, 'user')
  assert.notEqual(saved.password, password)
  assert.ok(await verify(password, saved.password))
  assert.equal((await a.request('/login', { email, password: randomUUID() })).status, 401)
  const logged = await a.login(email)
  assert.notEqual(guest.cookie, logged.cookie)
  assert.equal(
    db.prepare('SELECT digest FROM sessions').get().digest,
    digest(logged.cookie.split('=')[1]),
  )
  assert.equal((await a.request('/admin')).status, 403)
  const payment = {
    from: 'checking',
    amount: '50.01',
    request: logged.html.match(/name="request" value="([a-f0-9]+)"/)[1],
  }
  assert.equal((await a.request('/transfer', { ...payment, csrf: guest.csrf })).status, 403)
  assert.equal((await a.request('/transfer', { ...payment, user_id: '2' })).status, 303)
  assert.equal((await a.request('/transfer', payment)).status, 303)
  assert.equal(db.prepare('SELECT count(*) n FROM transfers').get().n, 1)
  const page = await a.request('/dashboard')
  assert.ok(page.html.includes('$2,449.99') && page.html.includes('$1,050.01'))
  payment.request = page.html.match(/name="request" value="([a-f0-9]+)"/)[1]
  for (const amount of ['0', '-1', '0.001', '1e2', '2450']) {
    assert.equal((await a.request('/transfer', { ...payment, amount })).status, 400)
  }
  assert.equal((await a.request('/transfer', { ...payment, from: 'savings' })).status, 303)
  assert.ok((await a.request('/dashboard')).html.includes('$2,500.00'))
  assert.equal((await a.request('/theme', { theme: 'dark' })).status, 303)
  assert.match((await a.request('/settings')).html, /data-theme="dark"/)
  createUser(db, 'admin@example.com', await hashPassword(password), 'admin')
  await b.login('admin@example.com')
  assert.equal((await b.request('/admin')).status, 200)
  assert.doesNotMatch((await b.request('/dashboard')).html, /50[.]01/)
  assert.match((await a.request('/dashboard')).html, /50[.]01/)
  await a.request('/logout', {})
  assert.equal((await a.request('/dashboard', null, { cookie: logged.cookie })).status, 303)
})

test('idle and absolute expiry, password replacement and global revocation', async (t) => {
  const { db, client } = await setup(t)
  const email = 'member@example.com'
  createUser(db, email, await hashPassword(password))
  const a = client(),
    b = client()
  for (const sql of ['UPDATE sessions SET seen=?', 'UPDATE sessions SET created=?']) {
    await a.login(email)
    db.prepare(sql).run(Date.now() - (sql.includes('seen') ? idle : lifetime))
    assert.equal((await a.request('/settings')).status, 303)
  }
  await a.login(email)
  await b.login(email)
  const next = randomUUID()
  assert.equal(
    (await a.request('/password', { current: password, password: next })).status,
    303,
  )
  assert.equal((await b.request('/dashboard')).status, 303)
  await a.login(email, next)
  await a.request('/revoke', {})
  assert.equal(db.prepare('SELECT count(*) AS n FROM sessions').get().n, 0)
})

test('opening the local database again keeps existing transfers', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'bedrock-'))
  let db = openStore(dir)
  t.after(() => {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  createUser(db, 'sample@example.com', 'test-only')
  db.exec("INSERT INTO transfers(user_id,request,occurred,cents) VALUES(1,'example',1,2550)")
  db.close()
  db = openStore(dir)
  assert.equal(db.prepare('SELECT cents FROM transfers').get().cents, 2550)
})
