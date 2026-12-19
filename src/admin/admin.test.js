import test from 'node:test'
import assert from 'node:assert/strict'
import { setup, password } from '../../test-support/server.js'
import { hashPassword } from '../security/passwords.js'
import { createUser } from '../authentication/authService.js'
import { activityHistory } from './adminService.js'
import { audit } from './auditRepository.js'

// Check the displayed event order and the limit independently of HTML rendering.
test('activity keeps the newest 50 events and labels unknown visitors', async (t) => {
  const { db } = await setup(t)
  for (let i = 0; i < 52; i++) {
    audit(db, null, 'event.' + i)
  }
  const rows = activityHistory(db)
  assert.equal(rows.length, 50)
  assert.equal(rows[0].email, 'Anonymous')
  assert.equal(rows[0].event, 'event.51')
  assert.equal(rows.at(-1).event, 'event.2')
})

// The admin route must enforce the role even when someone requests it directly.
test('only administrators can read the escaped audit table', async (t) => {
  const { db, client } = await setup(t)
  const hash = await hashPassword(password)
  createUser(db, 'guest@example.com', hash)
  createUser(db, 'admin@example.com', hash, 'admin')
  const guest = client()
  await guest.login('guest@example.com')
  assert.equal((await guest.request('/admin')).status, 403)
  const admin = client()
  await admin.login('admin@example.com')
  audit(db, null, '<example>')
  const page = await admin.request('/admin')
  assert.equal(page.status, 200)
  assert.ok(page.html.includes('&lt;example&gt;'))
  assert.ok(page.html.includes('admin@example.com'))
})
