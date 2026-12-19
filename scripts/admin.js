import { config } from '../src/config.js'
import { openStore, createUser } from '../src/store.js'
import { validEmail, hashPassword, token } from '../src/security.js'

const email = (process.argv[2] || '').trim().toLowerCase()
if (!validEmail(email)) throw Error('Usage: npm run admin -- you@example.com')
if (!process.stdout.isTTY)
  throw Error('Use a private interactive terminal to receive the generated password')
const db = openStore(config().data)
try {
  const pass = token().slice(0, 40)
  if (!createUser(db, email, await hashPassword(pass), 'admin'))
    throw Error('Email already registered')
  console.log(
    'Admin created. Save this password privately, then change it in Settings.\n' + pass,
  )
} finally {
  db.close()
}
