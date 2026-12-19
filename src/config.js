import {resolve} from 'node:path'

export function config(env = process.env) {
  const port = Number(env.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT')
  const prod = env.NODE_ENV === 'production'
  if (!['production','development'].includes(env.NODE_ENV ?? 'development')) throw Error('Invalid NODE_ENV')
  const local = 'http://127.0.0.1:' + port
  const origin = env.ORIGIN ?? local
  const url = new URL(origin)
  if (origin !== url.origin || (prod ? url.protocol !== 'https:' : origin !== local))
    throw Error('Use the exact HTTPS origin in production or '+local+' in development')
  return {port, prod, origin, data:resolve(env.DATA_DIR || 'data'), register:env.ALLOW_REGISTRATION === 'true'}
}
