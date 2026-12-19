# Bedrock

A local banking demo for learning Node.js, SQLite and server-rendered HTML.
Use fictional data only. Node.js 26 or newer includes everything you need.

## First run

1. Copy [.env.example](.env.example) to `.env` if you don’t already have one.
2. Run `npm run admin -- you@example.com` once. Save the generated password privately.
3. Run `npm start` and open the address printed in the terminal.
4. Sign in and change your password in Settings.

On later visits, run `npm start`. Press Ctrl+C to stop the server.

## Required settings

Both startup commands read these values from `.env` or the process environment.
Missing or blank values stop startup. Restart after editing.

| Setting | Example | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Local HTTP port from 1 to 65535 |
| `DATA_DIR` | `./data` | Folder containing `bedrock.sqlite` |
| `ALLOW_REGISTRATION` | `false` | Set to `true` to allow new accounts |

## Tests

Run `npm test` for the full suite. Each feature also has its own tests.
Tests use temporary databases and leave your demo accounts alone.

| Feature | Run from the project root |
| --- | --- |
| [Banking](src/banking/) | `node --test src/banking/bank.test.js` |
| [Authentication](src/authentication/) | `node --test src/authentication/auth.test.js` |
| [Settings](src/settings/) | `node --test src/settings/settings.test.js` |
| [Admin](src/admin/) | `node --test src/admin/admin.test.js` |

[Follow a transfer](ARCHITECTURE.md) · [Read the code](READING.md) · [Review security](SECURITY.md)
