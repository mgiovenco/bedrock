// Turn the configured database folder into an absolute path.
import { resolve } from 'node:path'

// Report the exact setting that needs attention without printing its value.
function required(env, name) {
  // Environment variables arrive as strings. A missing key gives us undefined.
  const value = env[name]
  // Treat an empty string or whitespace alone as a missing setting.
  if (typeof value !== 'string' || value.trim() === '') {
    throw Error('Missing ' + name + '. Set it in .env or the process environment.')
  }
  return value
}

// Both startup commands validate settings before opening the database.
export function config(env = process.env) {
  // Refuse production mode even if all the local settings are valid.
  if (env.NODE_ENV === 'production') {
    throw Error('Bedrock is a local learning app')
  }

  // Check the text before conversion so inputs like 3e3 cannot silently become 3000.
  const portText = required(env, 'PORT')
  const port = Number(portText)
  if (!/^[0-9]+$/.test(portText) || port < 1 || port > 65535) {
    throw Error('Invalid PORT. Use a whole number from 1 to 65535.')
  }

  // Never let a missing directory silently select a different database.
  const directory = required(env, 'DATA_DIR')
  // The string 'false' is truthy in JavaScript, so compare the text explicitly.
  const registration = required(env, 'ALLOW_REGISTRATION')
  if (registration !== 'true' && registration !== 'false') {
    throw Error('Invalid ALLOW_REGISTRATION. Use true or false.')
  }

  // Only return a settings object once every required value has passed.
  return {
    port,
    // Keep the HTTP listener and form origin on the same local address.
    origin: 'http://127.0.0.1:' + port,
    // Resolve relative paths from the working directory.
    data: resolve(directory),
    // Convert the validated text to a boolean.
    register: registration === 'true',
  }
}
