import { randomBytes, createHash } from 'node:crypto'
import * as sessions from '../authentication/sessionRepository.js'

// Guest forms and signed-in requests use separate cookies.
export const sid = 'bedrock-sid'
export const guest = 'bedrock-guest'

// Encode 32 random bytes as 64 hexadecimal characters.
export const token = () => randomBytes(32).toString('hex')
// Compute the stable digest used to find a session without storing its raw token.
export const digest = (s) => createHash('sha256').update(s).digest('hex')
// Allow 30 minutes of inactivity, measured in milliseconds.
export const idle = 30 * 60_000,
  // Cap the session at eight hours even if it stays active.
  lifetime = 8 * 60 * 60_000

// Extract one Bedrock token by cookie name.
export function cookie(req, name) {
  // Start with an empty string if the browser sent no cookies.
  const pair = (req.headers.cookie || '')
    // Separate the individual name and value pairs.
    .split(';')
    // Remove spaces around each pair.
    .map((p) => p.trim())
    // Match the whole name before the equals sign.
    .find((p) => p.startsWith(name + '='))
  // Skip the name and equals sign when a match exists.
  const v = pair?.slice(name.length + 1)
  // Accept only the exact token format generated above.
  return v && /^[a-f0-9]{64}$/.test(v) ? v : ''
}

// Set a token or clear it with an age of zero.
export function setCookie(res, name, value, age) {
  // Append rather than replacing any earlier cookies in this response.
  res.appendHeader(
    // Use the HTTP header the browser reads for cookies.
    'Set-Cookie',
    // Apply the cookie across paths, restrict cross-site use and keep it out of page scripts.
    name + '=' + value + '; Path=/; SameSite=Strict; HttpOnly; Max-Age=' + age,
  )
}

// Recheck expiry on every lookup, even between cleanup runs.
export function currentUser(db, raw) {
  if (!raw) {
    return
  }
  const now = Date.now()
  return sessions.findUser(db, digest(raw), now - idle, now - lifetime)
}
