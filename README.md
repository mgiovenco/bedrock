# Bedrock

Learn how a browser, a Node.js server and SQLite work together by moving simulated money between
checking and savings. Use fictional data only.

## Run on your computer

Use Node.js 26. No package installation or separate database setup is needed.

1. In the Bedrock folder, run `npm run admin -- you@example.com` once. Copy the generated
   password privately.
2. Run `npm start` and open [Bedrock](http://127.0.0.1:3000).
3. Sign in and change your password in Settings. On later visits just run `npm start`.

## Try a transfer

Checking starts at $2,500 and savings at $1,000. Move $25.50 from checking to savings. Checking
should show $2,474.50 and savings $1,025.50. Refresh the page. The transfer appears once and the
total stays at $3,500.

Stop the server with Ctrl+C. Run `npm test` to exercise the app with temporary databases.

## Explore the code

- [Follow a request](ARCHITECTURE.md) from the form to SQLite and back.
- [Explore the security checks](SECURITY.md) that keep accounts separate.

The server listens only on 127.0.0.1. It saves local data in `data/bedrock.sqlite`. To try a
second user, copy `.env.example` to `.env`, set `ALLOW_REGISTRATION=true`, restart and sign out.
You can also change PORT or DATA_DIR there. Changing the data directory opens a different
database.

Start the [line-by-line walkthrough](READING.md) for notes on the source files, templates and configuration.
