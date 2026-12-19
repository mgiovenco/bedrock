# Reading Bedrock line by line

Start with [server.js](src/server.js). Read the comment above each statement, then follow its imports. The JavaScript, SQL, CSS and configuration files carry their own notes. The links below cover JSON, the private HTML templates and the documentation without changing what the browser receives. Blank lines and closing delimiters simply separate or finish the preceding block.

## package.json

| Source line | What it does |
| --- | --- |
| [1](package.json#L1) | Open the object npm reads to understand this project. |
| [2](package.json#L2) | Identify the package locally as bedrock. |
| [3](package.json#L3) | Record the current project version. |
| [4](package.json#L4) | Prevent accidental publication to the npm registry. GitHub visibility is separate. |
| [5](package.json#L5) | Use ES modules so JavaScript files can use import and export. |
| [6](package.json#L6) | Describe the supported runtime. |
| [7](package.json#L7) | Declare Node 26 or newer for the built-in features this demo uses. |
| [8](package.json#L8) | Close the runtime requirements. |
| [9](package.json#L9) | Define shortcuts that npm can run. |
| [10](package.json#L10) | npm start loads .env if present and starts the web server. |
| [11](package.json#L11) | npm run admin uses the same required settings to create the first administrator. |
| [12](package.json#L12) | npm test runs Node's built-in test discovery. |
| [13](package.json#L13) | Close the scripts section. |
| [14](package.json#L14) | Close the package object. |

## From JavaScript to an HTML page

Start with [dashboard.html](views/dashboard.html) and find `{{checkingBalance}}`.
Then open [bankController.js](src/controllers/bankController.js) and find the matching property. Try changing
the **Checking** caption in the HTML file, restart Node and reload the page.
The wording changes while the calculation in [bankModel.js](src/models/bankModel.js) stays the same.

### Follow a request

Look up `GET /dashboard` in [routes.js](src/routes.js). Follow `bank.dashboard` to its controller.

1. [app.js](src/app.js) authenticates the request and checks the route and permissions.
2. [bankController.js](src/controllers/bankController.js) prepares its display values. For example,
   `money(checking)` formats integer cents for the checking card.
3. [templates.js](src/rendering/templates.js) starts with [layout.html](views/layout.html).
   Node reads each template from disk once at startup. Every request gets fresh values.
4. The route returns the completed HTML. The browser fetches [style.css](public/style.css).
   No JavaScript runs in the browser.

### Reading the placeholders

| Example | How to read it |
| --- | --- |
| `{{title}}` | Find the title in the data for this page and escape it as HTML text. |
| `{{>header}}` | Insert a shared template from the server's fixed list. |
| `{{>content}}` | Insert the page chosen by the signed-in route. |
| `{{#notice}}…{{/notice}}` | Show the enclosed text when the notice is present. |
| `{{#rows}}…{{/rows}}` | Repeat the enclosed markup for each row. Inside the block, read values from that row. |

Use distinct names for nested sections. Use placeholders for text and quoted
attribute values only. Keep link destinations and form actions under server
control. The renderer treats user text as data even if it contains braces.
A missing value triggers an error. Pass an empty string explicitly for an
optional message that should stay hidden.

### Explore each file

| File | What to look for |
| --- | --- |
| [layout.html](views/layout.html) | The browser tab title, theme and stylesheet apply to all pages. Guests and signed-in users see different sections. |
| [login.html](views/login.html) | The action, password autocomplete hint, heading and alternate link change between sign-in and registration. |
| [dashboard.html](views/dashboard.html) | Three balances, a POST form to move money, a GET form for search and a loop that creates table rows. |
| [settings.html](views/settings.html) | Each form submits only its own action. Password changes and global sign-out end all sessions. |
| [admin.html](views/admin.html) | One row per audit event. Unknown accounts display as Anonymous. |
| [header.html](views/partials/header.html) | The links come from the authorized pages. The current page gets an accessible marker. |
| [brand.html](views/partials/brand.html) | The same SVG mountain appears on the sign-in page and the signed-in header. |
| [csrf.html](views/partials/csrf.html) | Each POST form includes a hidden anti-forgery token. The server verifies it on submission. |
| [footer.html](views/partials/footer.html) | The shared disclaimer reminds users the funds are simulated. |

### Try it yourself

Search for `{{title}}` on the dashboard. The search field should keep the literal
text. Then try opening `/views/dashboard.html` in the browser. The server returns
404 because it only exposes the rendered route and the designated stylesheet.
The source files are still readable by anyone with access to the repository.

## README.md

| Source line | What it does |
| --- | --- |
| [1](README.md#L1) | Start with the README to run the demo. |
| [3](README.md#L3) | The browser submits requests, Node runs the logic and SQLite persists it. |
| [4](README.md#L4) | Use made-up accounts because this is a learning exercise. |
| [6](README.md#L6) | These steps run the application locally. |
| [8](README.md#L8) | The example file gives you explicit values to review before starting. |
| [10](README.md#L10) | The double dash forwards the email argument to the admin script. |
| [11](README.md#L11) | The generated password appears in your terminal. |
| [12](README.md#L12) | The address points to the loopback network interface. |
| [13](README.md#L13) | The account survives a restart. |
| [15](README.md#L15) | Use these amounts as a manual check. |
| [17](README.md#L17) | Move 2550 cents from one account to the other. |
| [18](README.md#L18) | After the redirect, refresh fetches the dashboard again. |
| [19](README.md#L19) | Both accounts share a fixed total. |
| [21](README.md#L21) | The test runner uses temporary files separate from the demo database. |
| [23](README.md#L23) | Pick a reading path. |
| [25](README.md#L25) | Follow the transfer flow first. |
| [26](README.md#L26) | Read about the checks surrounding it next. |
| [28](README.md#L28) | The database file contains private local state. |
| [29](README.md#L29) | Choose true or false explicitly. The sample uses false. |
| [30](README.md#L30) | The server reads these values at startup. |
| [31](README.md#L31) | Switching the folder back restores access to the previous file. |

## ARCHITECTURE.md

| Source line | What it does |
| --- | --- |
| [1](ARCHITECTURE.md#L1) | Trace one action from the browser through the application. |
| [3](ARCHITECTURE.md#L3) | The server and database share a machine. Follow the link to see startup. |
| [4](ARCHITECTURE.md#L4) | Startup happens once, while the handler runs for each request. |
| [6](ARCHITECTURE.md#L6) | GET asks for a page. |
| [7](ARCHITECTURE.md#L7) | The session determines whose balances appear. |
| [8](ARCHITECTURE.md#L8) | Only the history display has this limit. |
| [9](ARCHITECTURE.md#L9) | POST submits the form fields. |
| [10](ARCHITECTURE.md#L10) | The account ID comes from trusted session state. |
| [11](ARCHITECTURE.md#L11) | Storing cents makes the arithmetic exact. |
| [12](ARCHITECTURE.md#L12) | The transaction keeps the balance check and insert together. |
| [13](ARCHITECTURE.md#L13) | The same request ID cannot move money twice. |
| [14](ARCHITECTURE.md#L14) | A redirect triggers a new GET. |
| [15](ARCHITECTURE.md#L15) | A failed transfer keeps the user on the form. |
| [17](ARCHITECTURE.md#L17) | Work through the arithmetic below. |
| [19](ARCHITECTURE.md#L19) | Existing tables survive subsequent startups. |
| [20](ARCHITECTURE.md#L20) | The sign of the amount records its direction. |
| [21](ARCHITECTURE.md#L21) | Equal positive and negative entries cancel. |
| [23](ARCHITECTURE.md#L23) | Use the GET form to filter by source account. |
| [24](ARCHITECTURE.md#L24) | The server filters the latest 20 entries before sending the page. |

## SECURITY.md

| Source line | What it does |
| --- | --- |
| [1](SECURITY.md#L1) | Use the exercises to connect each check with its purpose. |
| [3](SECURITY.md#L3) | Keep this local demonstration isolated. |
| [4](SECURITY.md#L4) | Use invented credentials for the sample. |
| [6](SECURITY.md#L6) | The tests show both allowed and rejected behavior. |
| [8](SECURITY.md#L8) | Authentication establishes which account signed in. |
| [9](SECURITY.md#L9) | Revoking the database sessions invalidates the old cookies. |
| [10](SECURITY.md#L10) | Authorization decides what the identified user may see. |
| [11](SECURITY.md#L11) | Access to audit events is separate from access to another account's history. |
| [12](SECURITY.md#L12) | The token binds a submission to the current browser session. |
| [13](SECURITY.md#L13) | The server independently validates the fields. |
| [14](SECURITY.md#L14) | Routes decide which files are public. |
| [15](SECURITY.md#L15) | The server source has no public route. |
| [17](SECURITY.md#L17) | Avoid committing real settings or local data. |
