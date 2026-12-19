// Use the same data directory as the web server.
import { config } from '../src/config.js'
// Reuse the database and account helpers.
import { openStore } from '../src/database/database.js'
import { createUser } from '../src/authentication/authService.js'
// Load the email check, password hashing and random token generator.
import { validEmail, hashPassword } from '../src/security/passwords.js'
import { token } from '../src/security/sessions.js'

// Validate the same settings as the server before processing the command.
const cfg = config()

// Node puts the first argument after the script name at index 2. Normalize it for login.
const email = (process.argv[2] || '').trim().toLowerCase()
// Explain how to run the command if the address is missing or malformed.
if (!validEmail(email)) {
  throw Error('Usage: npm run admin -- you@example.com')
}
// Check whether standard output goes to an interactive terminal.
if (!process.stdout.isTTY) {
  // Stop before a generated password could be written to a redirected output file.
  throw Error('Use a private interactive terminal to receive the generated password')
}
// Open the same SQLite file used by npm start.
const db = openStore(cfg.data)
// Guarantee cleanup even if account creation fails.
try {
  // Take 40 random hexadecimal characters for the initial password.
  const pass = token().slice(0, 40)
  // Hash it before inserting the account with the explicit admin role.
  if (!createUser(db, email, await hashPassword(pass), 'admin')) {
    // An existing email makes createUser return zero changes.
    throw Error('Email already registered')
  }
  // Print the initial password once.
  console.log(
    // The newline puts the password below the instructions.
    'Admin created. Save this password privately, then change it in Settings.\n' + pass,
  )
// This block runs on success and on errors.
} finally {
  // Release the database connection before the command exits.
  db.close()
}
