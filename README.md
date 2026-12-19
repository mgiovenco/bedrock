# Bedrock

A small, server-rendered Node.js starter for private web applications. The sample is a financial research dashboard with eight fictional companies. Sign in, filter the table, star a company, reload the page and see your personal watchlist. Switch the theme in Settings or inspect recent account activity as an administrator.

**Zero npm dependencies.** No frontend build, Docker, remote fonts, market account or separate database service. All quotes, scores and charts are synthetic, including the miniature trend lines.

## Run in five minutes

Install the latest patched [Node.js 26 LTS](https://nodejs.org/en/download) with npm. From a private interactive terminal in the project root run

```sh
node --version
npm run admin -- you@example.com
npm start
```

Use an address you control. The admin command creates the database, runs migrations and displays a randomly generated password **once**. Store it in a password manager. It is never written to the project as plaintext. Avoid recording the terminal. The command refuses redirected output and will not overwrite an existing account.

Open **[http://127.0.0.1:3000](http://127.0.0.1:3000)**. Use that exact host, including the port. Sign in, select Settings, change your password and sign in again. A password change closes all sessions. Stop the server with Ctrl+C. Data persists in `data/bedrock.sqlite`. No installation command is necessary.

If you start before creating an account, run the admin command in another terminal in the same directory. A fresh clone contains no credentials. The CLI is an operator tool. Protect shell access accordingly.

## Try the application

1. Search the dashboard for Alpine and click its star. Open Watchlist, then reload. The star is saved for this account.
2. Change the theme in Settings. It follows the account between browsers. Sign out everywhere to revoke all of your sessions.
3. Administrators can inspect the last 50 authentication and account events under Admin. This role does not grant access to other users’ watchlists.
4. To test a standard account, copy `.env.example` to `.env`, set `ALLOW_REGISTRATION=true` and restart. Sign out and use Create account. Disable registration and restart when done. Signing up never grants administrator privileges. This demo does not verify ownership of email addresses.
5. Turn off JavaScript. Server-rendered pages, sign-in and form submissions still work. Only the local search enhancement disappears.

## How it fits together

```text
Browser   HTML, CSS, small search script
   │
   │ HTTPS in production
   ▼
Optional identity gate (Cloudflare Access)
   │
Caddy  ──►  Node HTTP on loopback
               │
               ├─ host, route, request budget, origin and form checks
               ├─ session lookup, CSRF and permissions
               ├─ market service and account-scoped queries
               ├─ SQLite on a private volume
               └─ HTML response or redirect
```

| Choice | Why it is here |
| --- | --- |
| Node.js 26, ES modules, native HTTP | One process with an explicit route allowlist. Small enough to read end to end. |
| Plain HTML, CSS, JavaScript | Forms handle mutations. The browser receives only permitted results. |
| Server-rendered SVG | Charts need no remote scripts. The sample trends are decorative. |
| `node:crypto` | Salted scrypt password hashes and random opaque session tokens. |
| `node:sqlite` | Transactions and prepared statements without a database daemon. The [SQLite API](https://nodejs.org/api/sqlite.html) is a release candidate. Pin and test the Node runtime. |
| `node:test` | Real HTTP requests against isolated temporary databases. |
| Caddy and systemd | HTTPS and process supervision for a single Ubuntu host. |

HTMX is optional and omitted. If partial updates become useful, serve a reviewed, pinned copy locally. Reuse the same route checks, supply the form token and escape HTML in every fragment. If you need real-time quotes, consider a separate authenticated Server-Sent Events endpoint with connection limits and periodic permission checks.

### Following a request

The server issues a temporary cookie and matching form token at login. On submission it checks the origin, form encoding, size, token and request budgets. It verifies the password asynchronously, generates a fresh random session identifier, stores its hash and sends the identifier in an HTTP-only cookie. The browser follows a redirect to the dashboard.

A star button posts a symbol, action and anti-forgery token. The server gets the owner from the session, checks the symbol against the catalog and executes a parameterized statement. A 303 redirect fetches the updated list. The client cannot choose the owner or supply a computed score.

An authorized reader can inspect or copy everything delivered to their browser. Keep secrets, proprietary algorithms, raw supplier responses and unauthorized records on the server. Authentication does not stop someone from recording results they can legitimately see.

## Commands and settings

| Command | Effect |
| --- | --- |
| `npm start` | Load optional .env, migrate SQLite and listen on IPv4 loopback |
| `npm run admin -- you@example.com` | Create one new local administrator |
| `npm test` | Exercise authentication, permissions, cookies, invalid requests, expiry, password replacement, watchlists and backups |
| `npm run backup` | Create an integrity-checked SQLite snapshot under backups without active sessions |
| `npm run backup -- /protected/directory` | Choose another destination |

| Environment variable | Default | Meaning |
| --- | --- | --- |
| NODE_ENV | development | Use production behind the trusted HTTPS proxy |
| PORT | 3000 | Local listening port |
| ORIGIN | http://127.0.0.1:3000 | Exact public origin with no trailing slash. HTTPS required in production |
| DATA_DIR | ./data | Database directory. Use an absolute private directory in production |
| ALLOW_REGISTRATION | false | Only the literal true enables account creation |

Local changes to environment variables require a restart. Existing shell variables take precedence over the optional file. Never commit real configuration or a database.

## Starting another project

Use a private repository for proprietary work. If the owner enables [Template repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-template-repository) under Settings, choose **Use this template**. Otherwise copy a clean checkout without its .git directory or runtime data.

1. Rename the package and replace the branding in `src/views.js`.
2. Replace `src/market.js` with your domain service. Use native fetch with timeouts, allowed destinations and bounded responses for external data.
3. Add a new numbered migration. Scope every private record to its owner.
4. Extend the route allowlists, add explicit authorization, render escaped output and test denial as well as success.
5. Read [Architecture](ARCHITECTURE.md), [Security](SECURITY.md) and [Deployment and recovery](DEPLOYMENT.md) before allowing anyone else in.

## Troubleshooting

- **Host rejected or form denied** — use the exact configured origin, allow cookies and refresh the form. Check proxy headers and the 15-minute guest cookie.
- **Already registered** — the CLI intentionally refuses account takeover. Use a new admin address or follow an approved operator recovery process.
- **Busy or too many requests** — let current password operations finish or wait for the request window to expire.
- **Empty database after restart** — verify DATA_DIR and the process working directory before creating users again.

This is an educational starter. It has no built-in MFA, password reset email or live market integration. Review the deployment for your threat model. GitHub Pages cannot host its Node process or SQLite database.
