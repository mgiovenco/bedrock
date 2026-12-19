import { config } from './config.js'
import { openStore } from './store.js'
import { app } from './app.js'

const cfg = config()
const db = openStore(cfg.data)

if (!db.prepare("SELECT 1 FROM users WHERE role='admin'").get())
  console.log(
    'First run: create an administrator in a separate terminal with npm run admin -- you@example.com',
  )

const server = app(db, cfg)
server.listen(cfg.port, '127.0.0.1', () => console.log('Bedrock listening at ' + cfg.origin))

// Finish pending requests before closing SQLite.
for (const signal of ['SIGTERM', 'SIGINT'])
  process.once(signal, () => server.close(() => db.close()))
