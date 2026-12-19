# How Bedrock works

[server.js](src/server.js) reads the configuration, opens [SQLite](src/database/database.js)
and starts the HTTP server. [routes.js](src/routes.js) lists the URLs and access rules.
[app.js](src/app.js) checks each request before calling its controller.

## Follow a transfer

On a new account, move $25.50 from checking to savings.

1. [dashboard.html](src/banking/dashboard.html) submits `POST /transfer`.
2. [bankController.js](src/banking/bankController.js) takes the user ID from the session.
3. [bankService.js](src/banking/bankService.js) converts $25.50 to 2,550 cents and checks for duplicate submissions and overdrafts.
4. [bankRepository.js](src/banking/bankRepository.js) records the transfer in SQLite.
5. The browser follows a redirect to `GET /dashboard`. Checking now shows $2,474.50 and savings shows $1,025.50.

Balances use every transfer. Search filters only the latest 20 by source account.

## Where the code lives

Each feature keeps its controller, service, database queries, HTML and tests together.
The features share [database setup](src/database/), [security checks](src/security/),
[rendering](src/rendering/) and the [page layout](views/layout.html).

The browser receives finished HTML and CSS. All JavaScript runs on the server.
