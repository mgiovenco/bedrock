// Test placeholder errors directly as well as through the HTTP routes.
import { render } from '../src/rendering/templates.js'
// Use the built-in test runner.
import test from 'node:test'
// Compare actual and expected results with strict assertions.
import assert from 'node:assert/strict'
// Create and remove isolated test folders.
import { mkdtempSync, rmSync } from 'node:fs'
// Find the system temporary folder.
import { tmpdir } from 'node:os'
// Combine path components on any supported OS.
import { join } from 'node:path'
// Generate throwaway credentials.
import { randomUUID } from 'node:crypto'
// Wait for an event as a promise.
import { once } from 'node:events'
// Test configuration without reading real settings.
import { config } from '../src/config.js'
// Use the real SQLite helpers on temporary data.
import { openStore } from '../src/database/database.js'
import { createUser } from '../src/models/userModel.js'
// Start the same server the learner runs locally.
import { app } from '../src/app.js'
// Reuse the security functions and expiry constants.
import { digest, idle, lifetime } from '../src/security/sessions.js'
import { hashPassword, verify } from '../src/security/passwords.js'
import { limiter } from '../src/security/rateLimiter.js'

// Make a fresh password for this test run.
const password = randomUUID()

// Build a temporary application for one test.
async function setup(t) {
  // Give this test a unique folder so it cannot modify the learner's data.
  const dir = mkdtempSync(join(tmpdir(), 'bedrock-'))
  // Create its tables from the real schema.
  const db = openStore(dir)
  // Allow registration unless a test disables it.
  const cfg = { register: true }
  // Connect the handler to this temporary database.
  const server = app(db, cfg)
  // Let the operating system choose a free local port.
  server.listen(0, '127.0.0.1')
  // Wait until the server is ready before making requests.
  await once(server, 'listening')
  // Schedule cleanup even when an assertion fails.
  t.after(async () => {
    // Wait for pending requests to finish.
    await new Promise((done) => server.close(done))
    // Release the SQLite file handle.
    db.close()
    // Remove only the temporary folder created by this test.
    rmSync(dir, { recursive: true, force: true })
  })
  // Share the actual port with both client and server.
  const origin = (cfg.origin = 'http://127.0.0.1:' + server.address().port)
  // Model one browser with its own cookie and hidden token.
  function client() {
    // Start without an anti-forgery token.
    let csrf = '',
      // Start without a session.
      cookie = ''
    // Allow optional form data and header overrides.
    async function request(path, data, extra = {}) {
      // Send the current cookie and origin unless overridden.
      const headers = { cookie, origin, ...extra }
      // Make a real HTTP request to the test server.
      const r = await fetch(origin + path, {
        // Inspect redirect status codes before following them.
        redirect: 'manual',
        // Attach the test browser's headers.
        headers,
        // Sending form data selects POST and includes the current form token.
        ...(data ? { method: 'POST', body: new URLSearchParams({ csrf, ...data }) } : {}),
      })
      // Read the response body as text.
      const html = await r.text()
      // Inspect the first cookie issued by the server.
      const fresh = r.headers.getSetCookie()[0]
      // Remember only its name and value for the next request.
      if (fresh) {
        cookie = fresh.split(';')[0]
      }
      // Extract the next form token when the page contains one.
      csrf = html.match(/name="csrf" value="(\w+)"/)?.[1] ?? csrf
      // Return everything needed for assertions.
      return { html, status: r.status, headers: r.headers, cookie, csrf }
    }
    // Simulate a sign-in using the default or supplied password.
    async function login(email, pass = password) {
      // Visit the page to collect a guest token.
      await request('/login')
      // Submit the credentials.
      const r = await request('/login', { email, password: pass })
      // Expect the server to redirect after success.
      assert.equal(r.status, 303)
      // Follow the redirect with the new cookie.
      const page = await request('/dashboard')
      // Confirm the private page loaded.
      assert.equal(page.status, 200)
      // Expose the dashboard for later checks.
      return page
    }
    // Give callers the two browser actions while keeping cookie state private.
    return { request, login }
  }
  // Return the test resources and browser factory.
  return { dir, db, cfg, client }
}

// Start with a complete configuration and change just one value at a time.
test('startup requires explicit local settings', () => {
  const env = { PORT: '4040', DATA_DIR: './demo', ALLOW_REGISTRATION: 'false' }
  // Valid settings keep the listener local and respect either registration choice.
  assert.equal(config(env).origin, 'http://127.0.0.1:4040')
  assert.equal(config(env).register, false)
  assert.equal(config({ ...env, ALLOW_REGISTRATION: 'true' }).register, true)
  assert.throws(() => config({ ...env, NODE_ENV: 'production' }), /local learning app/)

  // Missing or blank values must identify the exact key that stopped startup.
  for (const key of Object.keys(env)) {
    for (const value of [undefined, '', '   ']) {
      assert.throws(() => config({ ...env, [key]: value }), new RegExp('Missing ' + key))
    }
  }

  // Reject ambiguous numbers and typos instead of quietly choosing a setting.
  for (const PORT of ['0', '65536', '1.5', '3e3', 'abc']) {
    assert.throws(() => config({ ...env, PORT }), /Invalid PORT/)
  }
  for (const ALLOW_REGISTRATION of ['yes', 'FALSE', '0']) {
    assert.throws(() => config({ ...env, ALLOW_REGISTRATION }), /Invalid ALLOW_REGISTRATION/)
  }
})

test('rate budgets are independent for each caller', () => {
  // Create a counter unique to this test.
  const limit = limiter()
  // Use the first caller's entire one-request allowance.
  limit('a', 1, 60000)
  // A second call within the window should be refused.
  assert.throws(() => limit('a', 1, 60000), { status: 429 })
  // A different caller should still have its own allowance.
  limit('b', 1, 60000)
})

// Check public responses and invalid form handling.
test('only approved assets, strict form origin, cookie flags and headers', async (t) => {
  // Start the server with mutable test settings.
  const { client, cfg } = await setup(t)
  // Create an anonymous browser.
  const { request } = client()
  // Turn registration off.
  cfg.register = false
  // Try each unavailable path.
  for (const path of [
    // Disabled sign-up page.
    '/register',
    // Server implementation.
    '/src/app.js',
    // Local settings.
    '/.env',
    // Private database.
    '/data/bedrock.sqlite',
    // Unlisted script.
    '/vendor.js',
    // Neither the old script nor the private banking module may be fetched.
    '/ui.js',
    '/src/models/bankModel.js',
    '/src/routes.js',
    '/src/database/schema.sql',
    '/src/controllers/bankController.js',
  ])
    // Every unavailable path should return 404.
    assert.equal((await request(path)).status, 404)
  // Visitors must sign in before accessing admin tools.
  assert.equal((await request('/admin')).headers.get('location'), '/login')
  // Load the login page for header checks.
  const r = await request('/login')
  // Separate the cookie name and value from its attributes.
  const [pair, ...flags] = r.headers.get('set-cookie').split('; ')
  // Expect a guest cookie before authentication.
  assert.match(pair, /^bedrock-guest=/)
  // Check the script restriction, cross-site policy and path.
  for (const flag of ['HttpOnly', 'SameSite=Strict', 'Path=/']) assert.ok(flags.includes(flag))
  // Keep referral details on this origin.
  assert.equal(r.headers.get('referrer-policy'), 'same-origin')
  // Prevent framing through the content policy.
  assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/)
  // Private responses should opt out of caching.
  assert.equal(r.headers.get('cache-control'), 'no-store')
  // The browser gets CSS and HTML, with scripts forbidden by policy.
  assert.match(r.headers.get('content-security-policy'), /script-src 'none'/)
  assert.doesNotMatch(r.html, /<script/i)
  assert.match((await request('/style.css')).headers.get('content-type'), /text\/css/)
  // A mismatched guest token must fail.
  assert.equal((await request('/login', { csrf: 'bad' })).status, 403)
  // Check the response to a foreign form submission.
  assert.equal(
    // Send a different origin while keeping the form token.
    (await request('/login', {}, { origin: 'https://elsewhere.invalid' })).status,
    // Expect the server to refuse it.
    403,
  )
  // Exceed the body limit and expect the payload-too-large status.
  assert.equal((await request('/login', { payload: 'a'.repeat(8300) })).status, 413)
})

// Exercise separate user and administrator accounts.
test('signup ignores requested roles, sessions rotate, records stay private', async (t) => {
  // Start with an empty test database.
  const { db, client } = await setup(t)
  // Create the ordinary user's browser.
  const a = client(),
    // Keep a separate cookie jar for the administrator.
    b = client(),
    // Use a fictional address.
    email = 'person@example.com'
  // Obtain the sign-up form token.
  const guest = await a.request('/register')
  // Submit a role field that the registration handler should ignore.
  assert.equal((await a.request('/register', { email, password, role: 'admin' })).status, 303)
  // Read the newly saved account.
  const saved = db.prepare('SELECT * FROM users').get()
  // Confirm sign-up created an ordinary user.
  assert.equal(saved.role, 'user')
  // Confirm the stored value differs from the password.
  assert.notEqual(saved.password, password)
  // Check the saved hash still verifies correctly.
  assert.ok(await verify(password, saved.password))
  // A different password must fail.
  assert.equal((await a.request('/login', { email, password: randomUUID() })).status, 401)
  // Sign in with the correct password.
  const logged = await a.login(email)
  // Check that the guest cookie was replaced.
  assert.notEqual(guest.cookie, logged.cookie)
  // Compare the stored session identifier to the expected digest.
  assert.equal(
    // Read the database value.
    db.prepare('SELECT digest FROM sessions').get().digest,
    // Extract and hash the browser's session token.
    digest(logged.cookie.split('=')[1]),
  )
  // Verify the server enforces the role check.
  assert.equal((await a.request('/admin')).status, 403)
  // Build a sample transfer from the real dashboard.
  const payment = {
    // Use checking as the source.
    from: 'checking',
    // Include one cent to exercise decimal handling.
    amount: '50.01',
    // Reuse the unique ID from the form.
    request: logged.html.match(/name="request" value="([a-f0-9]+)"/)[1],
  }
  // A pre-login token cannot authorize the transfer.
  assert.equal((await a.request('/transfer', { ...payment, csrf: guest.csrf })).status, 403)
  // A supplied owner field cannot redirect the payment to another user.
  assert.equal((await a.request('/transfer', { ...payment, user_id: '2' })).status, 303)
  // Repeat the same submission to simulate a retry.
  assert.equal((await a.request('/transfer', payment)).status, 303)
  // Check that only one transfer was written.
  assert.equal(db.prepare('SELECT count(*) n FROM transfers').get().n, 1)
  // Load the updated balances.
  const page = await a.request('/dashboard')
  // Verify both sides of the transfer down to the cent.
  assert.ok(page.html.includes('$2,449.99') && page.html.includes('$1,050.01'))
  // Use the new form identifier for the next payment.
  payment.request = page.html.match(/name="request" value="([a-f0-9]+)"/)[1]
  // Try zero, a negative, excessive precision, exponent notation and an overdraft.
  for (const amount of ['0', '-1', '0.001', '1e2', '2450']) {
    // Each invalid amount should trigger a validation error.
    assert.equal((await a.request('/transfer', { ...payment, amount })).status, 400)
  }
  // Reverse the original transfer by choosing savings.
  assert.equal((await a.request('/transfer', { ...payment, from: 'savings' })).status, 303)
  // Check that checking returned to the starting balance.
  assert.ok((await a.request('/dashboard')).html.includes('$2,500.00'))
  // Save the preferred theme.
  assert.equal((await a.request('/theme', { theme: 'dark' })).status, 303)
  // Check the next document uses that theme.
  assert.match((await a.request('/settings')).html, /data-theme="dark"/)
  // Create a separate admin through the trusted helper.
  createUser(db, 'admin@example.com', await hashPassword(password), 'admin')
  // Use the second browser to sign in.
  await b.login('admin@example.com')
  // Verify access to the admin page.
  assert.equal((await b.request('/admin')).status, 200)
  // The administrator's dashboard should omit the user's payment.
  assert.doesNotMatch((await b.request('/dashboard')).html, /50[.]01/)
  // The owner should still see the payment.
  assert.match((await a.request('/dashboard')).html, /50[.]01/)
  // End the first browser's session.
  await a.request('/logout', {})
  // The old cookie must no longer open a private page.
  assert.equal((await a.request('/dashboard', null, { cookie: logged.cookie })).status, 303)
})

// Check both session clocks and account-wide sign-out.
test('idle and absolute expiry, password replacement and global revocation', async (t) => {
  // Set up the database and browser factory.
  const { db, client } = await setup(t)
  // Use a fictional member.
  const email = 'member@example.com'
  // Insert an ordinary user with a hashed password.
  createUser(db, email, await hashPassword(password))
  // Use one browser for password changes.
  const a = client(),
    // Use another to observe session removal.
    b = client()
  // Test inactivity and absolute age separately.
  for (const sql of ['UPDATE sessions SET seen=?', 'UPDATE sessions SET created=?']) {
    // Start with a valid session.
    await a.login(email)
    // Move the relevant timestamp back to its cutoff without waiting in real time.
    db.prepare(sql).run(Date.now() - (sql.includes('seen') ? idle : lifetime))
    // The expired session should redirect away from settings.
    assert.equal((await a.request('/settings')).status, 303)
  }
  // Sign in again in the first browser.
  await a.login(email)
  // Sign into the same account from the second browser.
  await b.login(email)
  // Generate a replacement password.
  const next = randomUUID()
  // Check the outcome of the password update.
  assert.equal(
    // Provide both current and new passwords.
    (await a.request('/password', { current: password, password: next })).status,
    // A successful update redirects to login.
    303,
  )
  // The other browser must lose access too.
  assert.equal((await b.request('/dashboard')).status, 303)
  // Verify the new password works.
  await a.login(email, next)
  // Request sign-out across devices.
  await a.request('/revoke', {})
  // Check that no session records remain.
  assert.equal(db.prepare('SELECT count(*) AS n FROM sessions').get().n, 0)
})

// Verify persistence independently of HTTP routes.
test('opening the local database again keeps existing transfers', (t) => {
  // Use a dedicated temporary folder.
  const dir = mkdtempSync(join(tmpdir(), 'bedrock-'))
  // Initialize a fresh database.
  let db = openStore(dir)
  // Schedule cleanup for the final connection.
  t.after(() => {
    // Release the reopened file.
    db.close()
    // Remove the test's private directory.
    rmSync(dir, { recursive: true, force: true })
  })
  // Create a placeholder owner for the foreign key. This test never signs in.
  createUser(db, 'sample@example.com', 'test-only')
  // Store a $25.50 entry directly so the test isolates persistence.
  db.exec("INSERT INTO transfers(user_id,request,occurred,cents) VALUES(1,'example',1,2550)")
  // Close the first connection.
  db.close()
  // Run normal startup against the same file.
  db = openStore(dir)
  // Verify initialization preserved the existing row.
  assert.equal(db.prepare('SELECT cents FROM transfers').get().cents, 2550)
})

test('dashboard search filters recent transfers on the server without changing balances', async (t) => {
  // Sign in with a temporary account and add entries in both directions.
  const { db, client } = await setup(t)
  const email = 'filter@example.com'
  const hash = await hashPassword(password)
  createUser(db, email, hash)
  createUser(db, 'other@example.com', hash)
  const browser = client()
  await browser.login(email)
  const insert = db.prepare('INSERT INTO transfers(user_id, request, occurred, cents) VALUES(?,?,?,?)')
  insert.run(1, 'old', 1, 4567)
  for (let i = 0; i < 19; i++) {
    insert.run(1, String(i), i + 2, 100)
  }
  insert.run(1, 'reverse', 21, -321)
  insert.run(2, 'private', 22, 8765)

  // Match table cells so that option labels cannot give a false positive.
  const filtered = await browser.request('/dashboard?search=%20ChEcKiNg%20')
  assert.equal(filtered.status, 200)
  assert.doesNotMatch(filtered.html, /<script|\$45\.67|\$87\.65|\$3\.21/i)
  assert.equal(filtered.html.split('<td>Checking → Savings</td>').length - 1, 19)
  assert.ok(filtered.html.includes('$2,438.54'))
  const reverse = await browser.request('/dashboard?search=savings')
  assert.ok(reverse.html.includes('$2,438.54'))
  assert.ok(reverse.html.includes('<td>Savings → Checking</td>'))
  assert.doesNotMatch(reverse.html, /<td>Checking → Savings<\/td>/)
  // Clear the query to restore both directions.
  const all = await browser.request('/dashboard')
  assert.ok(all.html.includes('$3.21') && all.html.includes('$1.00'))
  const empty = await browser.request('/dashboard?search=%22%3Ctag%3E')
  assert.match(empty.html, /No matching transfers/)
  assert.ok(empty.html.includes('&quot;&lt;tag&gt;'))
  assert.equal((await browser.request('/dashboard?search=' + 'a'.repeat(65))).status, 400)
})

// Exercise the real routes so the test covers both template selection and rendering.
test('private templates render on the server and user text stays literal', async (t) => {
  const { db, client } = await setup(t)
  const browser = client()

  // Check both modes of the public form before signing in.
  const signIn = await browser.request('/login')
  assert.match(signIn.html, /action="\/login"/)
  assert.match(signIn.html, /href="\/register"/)
  const signup = await browser.request('/register')
  assert.match(signup.html, /autocomplete="new-password"/)
  assert.doesNotMatch(signup.html, /<nav>|<script|{{/)

  // The header and transfer form should both be present for a signed-in user.
  const email = 'reader@example.com'
  createUser(db, email, await hashPassword(password))
  const page = await browser.login(email)
  assert.match(page.html, /href="\/dashboard" aria-current="page"/)
  assert.match(page.html, /Your first transfer will appear here/)
  assert.doesNotMatch(page.html, /href="\/admin"|<script|{{/)

  // A search string is data, even if it resembles a template instruction.
  const literal = '{{title}}{{>header}}"&<tag>'
  const result = await browser.request('/dashboard?search=' + encodeURIComponent(literal))
  assert.ok(result.html.includes('value="{{title}}{{&gt;header}}&quot;&amp;&lt;tag&gt;"'))

  // Signing in must not grant direct access to any template source.
  for (const name of ['layout', 'login', 'dashboard', 'settings', 'admin', 'partials/brand',
    'partials/csrf', 'partials/header', 'partials/footer']) {
    assert.equal((await browser.request('/views/' + name + '.html')).status, 404)
  }
})

// A typo in a template should be visible during development.
test('the renderer reports missing values and unknown page templates', () => {
  assert.throws(() => render('login', {}), /Missing template value theme/)
  const data = { theme: 'light', title: 'Example', links: [], csrf: 'sample' }
  assert.throws(() => render('unknown', data), /Unknown template unknown/)
})

// Exercise the access rules as a signed-out visitor, without relying on the navigation bar.
test('private routes require a session and reject the wrong HTTP method', async (t) => {
  const { client, cfg } = await setup(t)
  const { request } = client()

  // Private pages redirect guests. A POST to a read-only page has no route.
  for (const path of ['/dashboard', '/settings', '/admin']) {
    assert.equal((await request(path)).headers.get('location'), '/login')
    assert.equal((await request(path, {})).status, 404)
  }

  // Private actions require authentication and cannot be triggered with GET.
  for (const path of ['/transfer', '/theme', '/password', '/revoke', '/logout']) {
    assert.equal((await request(path, {})).status, 401)
    assert.equal((await request(path)).status, 404)
  }

  // Disabling registration removes both the form and the submission route.
  cfg.register = false
  assert.equal((await request('/register')).status, 404)
  assert.equal((await request('/register', {})).status, 404)
})
