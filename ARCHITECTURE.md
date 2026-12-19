# Follow a transfer

Bedrock is one Node.js process and one local SQLite file. Start in [server.js](src/server.js).
It reads settings, opens the database and listens for browser requests.

1. **Display the accounts.** A browser asks for `GET /dashboard`. [app.js](src/app.js) looks up
   the session. [views.js](src/views.js) prepares the data for the balances, a form and the 20
   latest transfers.
2. **Submit the form.** The browser sends `POST /transfer`. The server checks the session,
   origin and form token. It gets the account owner from the session.
3. **Move money.** [bank.js](src/bank.js) converts the amount to integer cents and checks the
   available funds inside a SQLite transaction. A unique request ID prevents a repeated
   submission from moving money twice.
4. **Show the result.** A successful transfer redirects to the dashboard. An invalid transfer
   returns the form with an error.

## How balances work

[store.js](src/store.js) creates missing tables from [schema.sql](src/schema.sql). Each transfer
stores one signed amount. Moving $25.50 into savings records 2550 cents. Moving it back records
−2550. The sum increases savings and decreases checking by the same amount.

Search for checking or savings to submit a GET form to the dashboard. Node filters the
latest 20 transfers by source account and returns fresh HTML. Clear restores both directions.

## Server-rendered pages

[templates.js](src/templates.js) loads private [HTML files](views/) at startup. It escapes text,
repeats rows and includes shared fragments. Only the finished page and stylesheet reach the browser.
