# Security in Bedrock

Bedrock is a local HTTP demo bound to `127.0.0.1`. Use fictional accounts and
simulated money. Keep passwords, `.env` and the SQLite database private.

| Check | Where it happens |
| --- | --- |
| Passwords | [passwords.js](src/security/passwords.js) hashes and verifies passwords using scrypt. |
| Sessions | [sessions.js](src/security/sessions.js) handles cookies and expiry. SQLite stores token digests. |
| Access | [app.js](src/app.js) enforces the permissions declared in [routes.js](src/routes.js). |
| Forms | [http.js](src/http.js) checks the origin and body size. [csrf.js](src/security/csrf.js) checks the form token. |
| Request limits | [rateLimiter.js](src/security/rateLimiter.js) counts requests in memory. |
| Data | [Banking queries](src/banking/bankRepository.js) bind values separately from SQL and scope transfers to the signed-in user. |
| Pages | [templates.js](src/rendering/templates.js) escapes dynamic values. The browser policy blocks scripts. |

Try signing in from two browsers, then choose **Sign out everywhere** in Settings.
Both browsers should return to sign-in on their next visit to a private page.
