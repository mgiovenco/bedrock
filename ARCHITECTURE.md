# Bedrock in eight files

[server.js](src/server.js) starts Node on the local address. It reads [config.js](src/config.js),
opens SQLite through [database.js](src/database.js) and starts [app.js](src/app.js).

## Follow a transfer

1. [dashboard.html](views/dashboard.html) submits `POST /transfer`.
2. [app.js](src/app.js) checks the request with [security.js](src/security.js).
   The route table points to `moveMoney` in the same file.
3. [banking.js](src/banking.js) checks the amount, request ID and available balance.
   It records the transfer in SQLite within a transaction.
4. On success, the browser follows a redirect to `GET /dashboard`.
   The server calculates balances from all transfers and shows the latest 20.
5. [templates.js](src/templates.js) fills the HTML with escaped values.
   The browser receives the rendered page and [CSS](public/style.css).

Account creation, sign-in, preferences and audit events live in [users.js](src/users.js).
The table definitions are in [schema.sql](src/schema.sql).
