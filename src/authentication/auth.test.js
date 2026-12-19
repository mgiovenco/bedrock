import test from 'node:test'
import assert from 'node:assert/strict'
import { setup, password } from '../../test-support/server.js'
import { hashPassword } from '../security/passwords.js'
import { createUser } from './authService.js'
import { startSession, endSession } from './authService.js'
import { currentUser } from '../security/sessions.js'
import { count } from './sessionRepository.js'

// A regular logout must leave another browser's session intact.
test('two sign-ins create independent sessions and logout removes just one', async (t) => {
  const { db } = await setup(t)
  const email = 'two@example.com'
  createUser(db, email, await hashPassword(password))
  const first = await startSession(db, email, password)
  const second = await startSession(db, email, password)
  const user = currentUser(db, first)
  assert.notEqual(first, second)
  assert.equal(count(db, user.id), 2)

  endSession(db, user.id, first)
  assert.equal(currentUser(db, first), undefined)
  assert.equal(currentUser(db, second).id, user.id)
  assert.equal(count(db, user.id), 1)
})

// Registration should never overwrite an existing account.
test('a duplicate email keeps the original role and credentials', async (t) => {
  const { db } = await setup(t)
  const email = 'same@example.com'
  const hash = await hashPassword(password)
  assert.equal(createUser(db, email, hash), 1)
  assert.equal(createUser(db, email, 'ignored', 'admin'), 0)
  const token = await startSession(db, email, password)
  assert.equal(currentUser(db, token).role, 'user')
})
