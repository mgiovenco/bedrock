// Use the SQLite driver built into Node.
import { DatabaseSync } from 'node:sqlite'
// Load helpers to create the data folder and read the schema.
import { mkdirSync, readFileSync } from 'node:fs'
// Build paths with the separator for this operating system.
import { join } from 'node:path'

// Run a synchronous callback as one database transaction.
export function transaction(db, fn) {
  // Acquire the write reservation before reading data that affects the update.
  db.exec('BEGIN IMMEDIATE')
  // Keep the callback and commit inside the error handler.
  try {
    // Run the caller's work and save its result.
    const value = fn()
    // Make all successful writes permanent together.
    db.exec('COMMIT')
    // Pass the result back only after the commit.
    return value
  // Handle failures in the work or commit.
  } catch (err) {
    // Undo this transaction's pending writes.
    db.exec('ROLLBACK')
    // Let the caller handle the original error.
    throw err
  }
}

// Open or initialize Bedrock's local storage.
export function openStore(dir) {
  // Create missing parent folders and request owner-only permissions where supported.
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  // Wait up to three seconds for a busy database.
  const db = new DatabaseSync(join(dir, 'bedrock.sqlite'), { timeout: 3000 })
  // Enforce references, enable write-ahead logging and restrict functions used by the schema.
  db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA trusted_schema=OFF')
  // Locate the SQL beside this module regardless of the working directory.
  const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
  // Apply the table and index definitions together.
  transaction(db, () => db.exec(schema))
  // Return the open connection for later queries.
  return db
}
