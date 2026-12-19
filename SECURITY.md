# Security exercises

This local HTTP demo is for fictional accounts and simulated transfers. Keep it on your
computer. Never use real banking credentials or customer data.

Read [the security modules](src/security/) alongside [the tests](test/bedrock.test.js).

- **Authentication.** Passwords are hashed. A random session cookie identifies a signed-in
  browser. SQLite stores a digest of the session token. Try signing out everywhere in Settings.
- **Authorization.** The server selects transfers by the signed-in user ID. An administrator can
  view account events but cannot view another user’s transfers through the app.
- **Forms.** The server checks the origin and anti-forgery token on submissions. Cookies use
  HttpOnly and SameSite=Strict. Amounts and transfer direction are validated on the server.
- **Files.** Only the stylesheet is public. The browser policy blocks scripts. Try
  opening `/src/app.js` in your browser. The server should return 404.

Keep the local database, passwords and .env file private.

## Where to find each check

- [passwords.js](src/security/passwords.js) verifies credentials.
- [sessions.js](src/security/sessions.js) reads cookies and checks expiry.
- [csrf.js](src/security/csrf.js) checks the hidden form token.
- [rateLimiter.js](src/security/rateLimiter.js) counts requests in time windows.
- [routes.js](src/routes.js) declares access rules and [app.js](src/app.js) enforces them.
