# Bedrock

Learn how a browser, a Node.js server and SQLite work together by moving simulated money between
checking and savings. Use fictional data only.

## Run on your computer

Use Node.js 26. Before running either command, copy `.env.example` to `.env` and review it.

1. In the Bedrock folder, run `npm run admin -- you@example.com` once. Copy the generated
   password privately.
2. Run `npm start` and open the local address printed in the terminal.
3. Sign in and change your password in Settings. On later visits just run `npm start`.

## Try a transfer

Checking starts at $2,500 and savings at $1,000. Move $25.50 from checking to savings. Checking
should show $2,474.50 and savings $1,025.50. Refresh the page. The transfer appears once and the
total stays at $3,500.

Stop the server with Ctrl+C. Run `npm test` to exercise the app with temporary databases.

## Explore the code

- [Follow a request](ARCHITECTURE.md) from the form to SQLite and back.
- [Explore the security checks](SECURITY.md) that keep accounts separate.

Both commands require PORT (1–65535), DATA_DIR (the SQLite folder) and
ALLOW_REGISTRATION (true or false). Set them in `.env` or the process environment.
Missing or blank settings stop startup. Restart after edits. Changing DATA_DIR opens
a different database. The server listens only on 127.0.0.1.

Start the [line-by-line walkthrough](READING.md) for notes on the source files, templates and configuration.

Edit the pages in [views/](views/) and restart Node to reload the templates. See the
[template walkthrough](READING.md#from-javascript-to-an-html-page) for an example.

## Learn the MVC pattern

Open [the route table](src/routes.js) and pick a URL. Follow its handler into
[controllers](src/controllers/), look up its data in [models](src/models/) and
find its HTML in [views](views/). The [transfer walkthrough](ARCHITECTURE.md)
shows how the pieces work together.
