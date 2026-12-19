import { resolve } from 'node:path'

export function config(env = process.env) {
  const port = Number(env.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT')
  if (env.NODE_ENV === 'production') throw Error('Bedrock is a local learning app')
  const origin = 'http://127.0.0.1:' + port
  return {
    port,
    origin,
    data: resolve(env.DATA_DIR || 'data'),
    register: env.ALLOW_REGISTRATION === 'true',
  }
}
