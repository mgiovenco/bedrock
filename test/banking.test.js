import test from 'node:test'
import assert from 'node:assert/strict'
import { setup, password } from '../test-support/server.js'
import { hashPassword } from '../src/security.js'
import { createUser } from '../src/users.js'
import { balances, transfer, recentTransfers } from '../src/banking.js'

// Spend the exact balance, retry the same request and then try one cent too much.
test('a transfer can empty checking but never overdraw it or repeat a debit', async (t) => {
  const { db } = await setup(t)
  createUser(db, 'owner@example.com', 'fixture-only')
  const payment = { from: 'checking', amount: '2500.00', request: 'a'.repeat(32) }
  assert.equal(transfer(db, 1, payment), undefined)
  assert.equal(transfer(db, 1, payment), undefined)
  const extra = { ...payment, amount: '0.01', request: 'b'.repeat(32) }
  assert.match(transfer(db, 1, extra), /not enough/)
  assert.equal(recentTransfers(db, 1).length, 1)
  assert.deepEqual(balances(db, 1), { checking: 0, savings: 350000 })
})

// A form ID is unique within an account, not across all customers.
test('two owners can submit the same request ID independently', async (t) => {
  const { db } = await setup(t)
  const request = 'c'.repeat(32)
  for (const id of [1, 2]) {
    createUser(db, 'owner' + id + '@example.com', 'fixture-only')
    transfer(db, id, { from: 'savings', amount: String(id), request })
    assert.equal(recentTransfers(db, id)[0].cents, -100 * id)
  }
  assert.equal(balances(db, 1).checking, 250100)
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
  // The default test server simulates an unavailable Fed API.
  assert.match(filtered.html, /Temporarily unavailable/)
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

test('the dashboard shows the dated Fed rate and reuses it on refresh', async (t) => {
  const fetchRateData = t.mock.fn(async () => Response.json({
    refRates: [{ type: 'EFFR', percentRate: 3.5, effectiveDate: '2026-01-05' }],
  }))
  const { db, client } = await setup(t, fetchRateData)
  const email = 'rate@example.com'
  createUser(db, email, await hashPassword(password))
  const browser = client()
  await browser.login(email)
  for (let i = 0; i < 2; i++) {
    const page = await browser.request('/dashboard')
    assert.ok(page.html.includes('3.50% as of 2026-01-05'))
  }
  assert.equal(fetchRateData.mock.callCount(), 1)
})
