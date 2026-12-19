// Session tokens, passwords and request checks all use Node's built-in modules.
import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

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
  return findUser(db, digest(raw), now - idle, now - lifetime)
}

// The database only receives a digest of the secret in the browser cookie.
export function insertSession(db, digest, id, now) {
  db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(digest, id, now, now)
}

// Require both a recent visit and an unexpired original login.
function findUser(db, digest, seenAfter, createdAfter) {
  return db
    .prepare(
      `SELECT users.id, email, role, theme FROM sessions JOIN users ON users.id = user_id
       WHERE digest = ? AND seen > ? AND created > ?`,
    )
    .get(digest, seenAfter, createdAfter)
}

// Refresh only the last visit. The original login time stays fixed.
export function touch(db, digest) {
  db.prepare('UPDATE sessions SET seen=? WHERE digest=?').run(Date.now(), digest)
}

// Settings shows how many browser sessions belong to this account.
export function sessionCount(db, id) {
  return db.prepare('SELECT count(*) AS n FROM sessions WHERE user_id=?').get(id).n
}

// Cleanup removes rows that have passed either time limit.
export function expire(db, seenBefore, createdBefore) {
  db.prepare('DELETE FROM sessions WHERE seen<=? OR created<=?').run(seenBefore, createdBefore)
}

// Ordinary logout ends one session. Global sign-out ends them all.
export function removeSession(db, digest) {
  db.prepare('DELETE FROM sessions WHERE digest=?').run(digest)
}

export function removeAllSessions(db, id) {
  db.prepare('DELETE FROM sessions WHERE user_id=?').run(id)
}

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

// A signed-in form carries a token tied to this particular session.
export function formToken(raw) {
  return digest('csrf:' + raw)
}

// Guest forms use the temporary guest cookie as the expected value instead.
export function checkForm(form, expected) {
  if (!expected || form.csrf !== expected) {
    throw new Failure(403)
  }
}

// Distinguish expected HTTP failures from unexpected errors.
export class Failure extends Error {
  // Accept the HTTP status the handler should return.
  constructor(status) {
    // Initialize the built-in Error message with that number.
    super(String(status))
    // Keep the numeric code for the response.
    this.status = status
  }
}

// Set browser policies before sending a response.
export function headers(res) {
  // Walk through the header names and their values.
  for (const [key, value] of Object.entries({
    // Tell the browser where resources may come from.
    'Content-Security-Policy':
      // Block browser scripts while allowing the local stylesheet and form submissions.
      "default-src 'none'; script-src 'none'; style-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    // Ask the browser to respect declared content types.
    'X-Content-Type-Options': 'nosniff',
    // Send referrer information only within this origin.
    'Referrer-Policy': 'same-origin',
    // Block framing in browsers that support this older header.
    'X-Frame-Options': 'DENY',
    // Ask caches to avoid storing private pages.
    'Cache-Control': 'no-store',
    // Disable device features the demo never uses.
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  }))
    // Attach each policy to the outgoing response.
    res.setHeader(key, value)
}


// Read a form from the incoming request stream.
export async function readForm(req, origin) {
  // Reject forms from a different origin.
  if (req.headers.origin !== origin) {
    throw new Failure(403)
  }
  // Check the media type before any optional parameters.
  if (req.headers['content-type']?.split(';')[0] !== 'application/x-www-form-urlencoded') {
    // Reject unsupported encodings before reading the body.
    throw new Failure(415)
  }
  // Collect small buffers until the form is complete.
  const chunks = []
  // Track total bytes across all buffers.
  let size = 0
  // Wait for each piece of the request.
  for await (const part of req) {
    // Count its bytes before retaining it.
    size += part.length
    // Stop once the body exceeds 8 KiB.
    if (size > 8192) {
      throw new Failure(413)
    }
    // Save this piece for decoding.
    chunks.push(part)
  }
  // Join bytes before decoding so a character split across chunks stays intact.
  const params = new URLSearchParams(Buffer.concat(chunks).toString())
  // Reject duplicate names so each field has one unambiguous value.
  if (new Set(params.keys()).size !== params.size) {
    throw new Failure(400)
  }
  // Return a plain object such as form.amount.
  return Object.fromEntries(params)
}

// Single-process, bounded fixed-window budgets.
// Build an independent request counter for one server.
export function limiter() {
  // Remember counts and expiry times by caller-defined key.
  const buckets = new Map()
  // Return a function that keeps access to this Map.
  return (key, max, ms) => {
    // Use the current time to decide whether a window expired.
    const now = Date.now()
    // Look up the counter for this address, user or action.
    let b = buckets.get(key)
    // Start a new window if needed.
    if (!b || b.until <= now) {
      // Avoid an unbounded number of distinct keys.
      if (buckets.size >= 10000) {
        // Free expired entries when the map fills.
        for (const [k, v] of buckets) if (v.until <= now) {
          buckets.delete(k)
        }
        // Reject further allocations if no space was freed.
        if (buckets.size >= 10000) {
          throw new Failure(429)
        }
      }
      // Start counting at zero and fix the end time.
      b = { count: 0, until: now + ms }
      // Keep the new counter for subsequent requests.
      buckets.set(key, b)
    }
    // Count this request first and reject it if it exceeds the allowance.
    if (++b.count > max) {
      throw new Failure(429)
    }
  }
}
