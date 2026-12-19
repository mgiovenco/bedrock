import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const derive = promisify(scrypt)
export const token = () => randomBytes(32).toString('hex')
export const digest = (s) => createHash('sha256').update(s).digest('hex')
export const idle = 30 * 60_000,
  lifetime = 8 * 60 * 60_000

export function validEmail(s) {
  return s.length <= 254 && /^[a-z0-9._+%-]+@[a-z0-9.-]+\.[a-z]{2,63}$/.test(s)
}

export function validPassword(s) {
  return [...s].length >= 15 && [...s].length <= 128
}

// Limit concurrent password checks because each one uses substantial memory.
let active = 0

async function kdf(pass, salt) {
  if (active >= 2) throw new Failure(503)
  active++
  try {
    return await derive(pass, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 })
  } finally {
    active--
  }
}

export async function hashPassword(pass) {
  const salt = token()
  return 's1:' + salt + ':' + (await kdf(pass, salt)).toString('hex')
}

export async function verify(pass, record) {
  // Run the same expensive check even when the email is unknown.
  const [version, salt, key] = (record || 's1:missing:' + '0'.repeat(128)).split(':')
  const actual = await kdf(pass, salt)
  return timingSafeEqual(actual, Buffer.from(key, 'hex')) && version === 's1' && Boolean(record)
}

export class Failure extends Error {
  constructor(status) {
    super(String(status))
    this.status = status
  }
}

export function headers(res) {
  for (const [key, value] of Object.entries({
    'Content-Security-Policy':
      "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'X-Frame-Options': 'DENY',
    'Cache-Control': 'no-store',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  }))
    res.setHeader(key, value)
}

export function cookie(req, name) {
  const pair = (req.headers.cookie || '')
    .split(';')
    .map((p) => p.trim())
    .find((p) => p.startsWith(name + '='))
  const v = pair?.slice(name.length + 1)
  return v && /^[a-f0-9]{64}$/.test(v) ? v : ''
}

export function setCookie(res, name, value, age) {
  res.appendHeader(
    'Set-Cookie',
    name + '=' + value + '; Path=/; SameSite=Strict; HttpOnly; Max-Age=' + age,
  )
}

export async function readForm(req, origin) {
  if (req.headers.origin !== origin) throw new Failure(403)
  if (req.headers['content-type']?.split(';')[0] !== 'application/x-www-form-urlencoded')
    throw new Failure(415)
  const chunks = []
  let size = 0
  for await (const part of req) {
    size += part.length
    if (size > 8192) throw new Failure(413)
    chunks.push(part)
  }
  const params = new URLSearchParams(Buffer.concat(chunks).toString())
  if (new Set(params.keys()).size !== params.size) throw new Failure(400)
  return Object.fromEntries(params)
}
// Single-process, bounded fixed-window budgets.
export function limiter() {
  const buckets = new Map()
  return (key, max, ms) => {
    const now = Date.now()
    let b = buckets.get(key)
    if (!b || b.until <= now) {
      if (buckets.size >= 10000) {
        for (const [k, v] of buckets) if (v.until <= now) buckets.delete(k)
        if (buckets.size >= 10000) throw new Failure(429)
      }
      b = { count: 0, until: now + ms }
      buckets.set(key, b)
    }
    if (++b.count > max) throw new Failure(429)
  }
}
