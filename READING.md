# Reading Bedrock

Choose one question and follow the named functions in order.

| Question | Start here | Follow it to |
| --- | --- | --- |
| How does startup work? | [server.js](src/server.js) | `config` and `openStore` |
| What happens at sign-in? | [app.js](src/app.js) → `credentials` | [users.js](src/users.js) → `startSession` |
| How does the next request identify me? | [security.js](src/security.js) → `currentUser` | `findUser` in the same file |
| How are balances calculated? | [banking.js](src/banking.js) → `balances` | The sum of signed transfer amounts in cents |

## Try a transfer

On a fresh account, move $25.50 from checking to savings. Checking falls to $2,474.50
and savings rises to $1,025.50. Refresh and confirm the total remains $3,500.
[The banking tests](test/banking.test.js) show how duplicate transfers are prevented.

## Read a template

Find `{{checkingBalance}}` in [dashboard.html](views/dashboard.html).
In [app.js](src/app.js), `showAccounts` formats the amount. The
[renderer](src/templates.js) inserts it into the page.

| Syntax | Meaning |
| --- | --- |
| `{{title}}` | Insert escaped text |
| `{{>header}}` | Include a shared HTML fragment |
| `{{#notice}}…{{/notice}}` | Show a message when present |
| `{{#rows}}…{{/rows}}` | Repeat markup for each record |
