import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const value = fn()
    db.exec('COMMIT')
    return value
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}

export function openStore(dir) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(join(dir, 'bedrock.sqlite'), { timeout: 3000 })
  db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA trusted_schema=OFF')
  const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
  transaction(db, () => db.exec(schema))
  return db
}

export function audit(db, id, event) {
  db.prepare('INSERT INTO audit(occurred,actor,event) VALUES(?,?,?)').run(Date.now(), id, event)
}

export function createUser(db, email, password, role = 'user') {
  return transaction(db, () => {
    const result = db
      .prepare('INSERT OR IGNORE INTO users(email,password,role) VALUES(?,?,?)')
      .run(email, password, role)
    if (result.changes) audit(db, result.lastInsertRowid, 'account.created')
    return result.changes
  })
}
