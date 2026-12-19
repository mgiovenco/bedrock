# Security exercises

This local HTTP demo is for fictional accounts and simulated transfers. Keep it on your
computer. Never use real banking credentials or customer data.

Read [security.js](src/security.js) alongside [the tests](test/bedrock.test.js).

- **Authentication.** Passwords are hashed. A random session cookie identifies a signed-in
  browser. SQLite stores a digest of the session token. Try signing out everywhere in Settings.
- **Authorization.** The server selects transfers by the signed-in user ID. An administrator can
  view account events but cannot view another user’s transfers through the app.
- **Forms.** The server checks the origin and anti-forgery token on submissions. Cookies use
  HttpOnly and SameSite=Strict. Amounts and transfer direction are validated on the server.
- **Files.** Only the designated CSS and JavaScript files are served as static assets. Try
  opening `/src/app.js` in your browser. The server should return 404.

Keep the local database, passwords and .env file private.
