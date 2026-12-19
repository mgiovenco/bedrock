// Use Node's path helper to turn relative folders into absolute paths.
import { resolve } from 'node:path'

// Read actual environment variables by default. Tests can supply a plain object.
export function config(env = process.env) {
  // Convert the port from text to a number, defaulting to 3000 when absent.
  const port = Number(env.PORT ?? 3000)
  // Reject fractional values and numbers outside the usable port range.
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT')
  // Stop if someone tries to run the learning demo in production mode.
  if (env.NODE_ENV === 'production') throw Error('Bedrock is a local learning app')
  // Build the exact local address used to validate requests.
  const origin = 'http://127.0.0.1:' + port
  // Group the settings into one object for the caller.
  return {
    // The server listens on this port.
    port,
    // The browser must submit forms from this origin.
    origin,
    // Resolve the database folder relative to the working directory.
    data: resolve(env.DATA_DIR || 'data'),
    // Only the literal text true opens the registration page.
    register: env.ALLOW_REGISTRATION === 'true',
  }
}
