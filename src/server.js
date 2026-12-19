// Load the function that reads local settings.
import { config } from './config.js'
// Import the helper that opens SQLite and creates any missing tables.
import { openStore } from './database/database.js'
// Ask the user model whether first-run setup is needed.
import { hasAdmin } from './authentication/userRepository.js'
// Import the function that builds the HTTP server and its routes.
import { app } from './app.js'

// Read settings once so every request uses the same configuration.
const cfg = config()
// Open the database in the configured folder and keep its connection for the server.
const db = openStore(cfg.data)

// Only print the setup hint when no administrator exists.
if (!hasAdmin(db)) {
  // Print the following message in the terminal running Node.
  console.log(
    // The command in this string is an example for you to run in a second terminal.
    'First run: create an administrator in a separate terminal with npm run admin -- you@example.com',
  // Finish the log call inside the first-run check.
  )
}

// Hand the database and settings to the request handler before accepting connections.
const server = app(db, cfg)
// Listen only on this computer. The callback prints the address once the port is ready.
server.listen(cfg.port, '127.0.0.1', () => console.log('Bedrock listening at ' + cfg.origin))

// Finish pending requests before closing SQLite.
// Register handlers for a stop request (SIGTERM) and Ctrl+C (SIGINT).
for (const signal of ['SIGTERM', 'SIGINT'])
  // On the first occurrence of each signal, stop accepting connections, then close SQLite.
  process.once(signal, () => server.close(() => db.close()))
