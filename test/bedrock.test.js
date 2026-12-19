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
// Test configuration without reading real settings.
import { config } from '../src/config.js'
// Use the real SQLite helpers on temporary data.
import { openStore } from '../src/database/database.js'
import { createUser } from '../src/authentication/authService.js'
import { setup, password } from '../test-support/server.js'
import { hashPassword, verify } from '../src/security/passwords.js'
import { digest } from '../src/security/sessions.js'
import { limiter } from '../src/security/rateLimiter.js'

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
    '/src/banking/bankRepository.js',
    '/src/routes.js',
    '/src/database/schema.sql',
    '/src/banking/bankController.js',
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
  for (const path of ['authentication/login', 'banking/dashboard', 'settings/settings', 'admin/admin']) {
    assert.equal((await browser.request('/src/' + path + '.html')).status, 404)
  }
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
