# Bedrock security

Bedrock is a local HTTP learning app. Use fictional data and keep your passwords,
`.env` and database private.

- [security.js](src/security.js) handles password hashing, cookies, session expiry,
  form checks, response headers and request limits.
- [app.js](src/app.js) checks access before calling each route handler.
  The stylesheet is the only static file served.
- [users.js](src/users.js) manages accounts and session revocation.
- [banking.js](src/banking.js) binds SQL values and uses the signed-in owner's ID.
- [templates.js](src/templates.js) escapes dynamic text. Browser scripts are blocked.

Try signing in from two browsers, then choose **Sign out everywhere** in Settings.
Both should return to sign-in on their next private page request.
