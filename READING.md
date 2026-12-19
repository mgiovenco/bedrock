# Reading Bedrock

Start with the inline comments in [server.js](src/server.js). To explore one feature,
choose a URL in [routes.js](src/routes.js) and follow its handler.

| Start here | What to look for |
| --- | --- |
| [Authentication](src/authentication/authController.js) | How signing in creates a session |
| [Banking](src/banking/bankController.js) | How a transfer changes the displayed balances |
| [Settings](src/settings/settingsController.js) | Why changing a password ends all sessions |
| [Admin](src/admin/adminController.js) | How recent account events reach the activity table |

## Read a template

Find `{{checkingBalance}}` in [dashboard.html](src/banking/dashboard.html).
The [controller](src/banking/bankController.js) formats the amount and the
[renderer](src/rendering/templates.js) inserts it into the page.

| Syntax | Meaning |
| --- | --- |
| `{{title}}` | Insert escaped text |
| `{{>header}}` | Include a shared HTML fragment |
| `{{#notice}}…{{/notice}}` | Show a message when present |
| `{{#rows}}…{{/rows}}` | Repeat the markup for each record |

Try renaming the Checking caption. Restart Node to reload the template.
The label changes while the [balance calculation](src/banking/bankService.js) stays the same.

## Read a test

Open [bank.test.js](src/banking/bank.test.js) to see how a repeated transfer is handled.
[Shared tests](test/bedrock.test.js) cover workflows across features.
The [test helper](test-support/server.js) creates a temporary server and database.
