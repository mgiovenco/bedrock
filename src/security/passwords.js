// Password checks use Node's built-in scrypt implementation.
import { scrypt, timingSafeEqual } from 'node:crypto'
import { token } from './sessions.js'
import { Failure } from '../http.js'
// Load Node's callback-to-promise adapter.
import { promisify } from 'node:util'

// Wrap scrypt so callers can await its result.
const derive = promisify(scrypt)

// Check the normalized email supplied by the caller.
export function validEmail(s) {
  // Limit length and check a simple email shape. This cannot prove ownership.
  return s.length <= 254 && /^[a-z0-9._+%-]+@[a-z0-9.-]+\.[a-z]{2,63}$/.test(s)
}

// Check the password length on the server.
export function validPassword(s) {
  // Spread the string to count Unicode code points, allowing 15 through 128.
  return [...s].length >= 15 && [...s].length <= 128
}

// Limit concurrent password checks because each one uses substantial memory.
// Count password operations still running in this process.
let active = 0

// Derive bytes from a password and a per-account salt.
async function kdf(pass, salt) {
  // Ask the caller to retry if two jobs are already running.
  if (active >= 2) {
    throw new Failure(503)
  }
  // Reserve one slot before starting asynchronous work.
  active++
  // Ensure the slot is eventually released.
  try {
    // Ask scrypt for 64 bytes with explicit work factors and a 192 MiB memory ceiling.
    return await derive(pass, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 })
  // Run cleanup whether the promise resolves or rejects.
  } finally {
    // Return the slot to the next request.
    active--
  }
}

// Build a password record for SQLite.
export async function hashPassword(pass) {
  // Use fresh randomness so identical passwords get different records.
  const salt = token()
  // Save the format version, salt and derived bytes in one string.
  return 's1:' + salt + ':' + (await kdf(pass, salt)).toString('hex')
}

// Check a candidate against an existing record.
export async function verify(pass, record) {
  // Run the same expensive check even when the email is unknown.
  // Split the saved fields or supply a dummy record for an unknown account.
  const [version, salt, key] = (record || 's1:missing:' + '0'.repeat(128)).split(':')
  // Repeat the calculation with the original salt.
  const actual = await kdf(pass, salt)
  // Compare equal-length buffers and require a recognized version and a real record.
  return timingSafeEqual(actual, Buffer.from(key, 'hex')) && version === 's1' && Boolean(record)
}
