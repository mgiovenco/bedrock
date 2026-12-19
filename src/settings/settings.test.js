import test from 'node:test'
import assert from 'node:assert/strict'
import { setup, password } from '../../test-support/server.js'
import { hashPassword } from '../security/passwords.js'
import { createUser } from '../authentication/authService.js'
import { randomUUID } from 'node:crypto'
import { idle, lifetime } from '../security/sessions.js'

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

// A rejected preference must not change the theme stored for either user.
test('theme changes stay with the signed-in account', async (t) => {
  const { db, client } = await setup(t)
  const hash = await hashPassword(password)
  createUser(db, 'first@example.com', hash)
  createUser(db, 'second@example.com', hash)
  const first = client()
  const second = client()
  await first.login('first@example.com')
  await second.login('second@example.com')
  assert.equal((await first.request('/theme', { theme: 'dark' })).status, 303)
  assert.equal((await first.request('/theme', { theme: 'unknown' })).status, 400)
  assert.match((await first.request('/settings')).html, /data-theme="dark"/)
  assert.match((await second.request('/settings')).html, /data-theme="light"/)
})
