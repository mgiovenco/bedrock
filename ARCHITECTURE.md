# Follow a transfer

Bedrock is one Node.js process and one local SQLite file. Start in [server.js](src/server.js).
It reads settings, opens the database and listens for browser requests.

1. **Display the accounts.** A browser asks for `GET /dashboard`. [app.js](src/app.js) looks up
   the session. [bankController.js](src/controllers/bankController.js) prepares the data for the balances, a form and the 20
   latest transfers.
2. **Submit the form.** The browser sends `POST /transfer`. The server checks the session,
   origin and form token. It gets the account owner from the session.
3. **Move money.** [bankModel.js](src/models/bankModel.js) converts the amount to integer cents and checks the
   available funds inside a SQLite transaction. A unique request ID prevents a repeated
   submission from moving money twice.
4. **Show the result.** A successful transfer redirects to the dashboard. An invalid transfer
   returns the form with an error.

## How balances work

[database.js](src/database/database.js) creates missing tables from [schema.sql](src/database/schema.sql). Each transfer
stores one signed amount. Moving $25.50 into savings records 2550 cents. Moving it back records
−2550. The sum increases savings and decreases checking by the same amount.

Search for checking or savings to submit a GET form to the dashboard. Node filters the
latest 20 transfers by source account and returns fresh HTML. Clear restores both directions.

## Server-rendered pages

[templates.js](src/rendering/templates.js) loads private [HTML files](views/) at startup. It escapes text,
repeats rows and includes shared fragments. Only the finished page and stylesheet reach the browser.

## Reading the MVC structure

Start with [routes.js](src/routes.js). Find `POST /transfer` and read the access rule and
handler from left to right. The handler runs only after [app.js](src/app.js) checks the
request. The stylesheet is the only static asset and is served directly by app.js.

| Part | Example | Responsibility |
| --- | --- | --- |
| Controller | [bankController.js](src/controllers/bankController.js) | Get the owner from the session, call the model and choose a page or redirect. |
| Model | [bankModel.js](src/models/bankModel.js) | Validate the amount, apply the balance rules and run the SQL. |
| View | [dashboard.html](views/dashboard.html) | Describe the form and display the values that the controller supplies. |

For a second example, follow `GET /admin`. The route requires an administrator.
[adminController.js](src/controllers/adminController.js) asks [auditModel.js](src/models/auditModel.js)
for the latest events, formats their timestamps and displays [admin.html](views/admin.html).

## Shared code

- [http.js](src/http.js) reads form bodies and supplies headers, responses and redirects.
- [authController.js](src/controllers/authController.js) handles sign-in, registration and logout.
  [settingsController.js](src/controllers/settingsController.js) handles preferences, password
  changes and signing out everywhere.
- [userModel.js](src/models/userModel.js) owns account queries.
  [sessionModel.js](src/models/sessionModel.js) owns session queries.
- [security/](src/security/) separates password checks, session cookies, form tokens and rate limits.
- [page.js](src/rendering/page.js) adds the shared navigation and theme before calling the renderer.

The file layout changes how you find code. It requires no database conversion.
