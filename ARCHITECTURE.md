# Architecture

Bedrock is a modular monolith. A single Node process owns the HTTP listener and SQLite connection. No service discovery, API gateway or browser bundle is needed.

| Location | Responsibility |
| --- | --- |
| src/server.js | Composition, loopback binding and graceful shutdown |
| src/config.js | Validate environment and public origin |
| src/app.js | HTTP allowlist, identity, permissions and request handling |
| src/security.js | Session primitives, KDF, form validation, headers and throttling |
| src/store.js | Database setup, migrations and account operations |
| src/bank.js | Demo balances and transfers in integer cents |
| src/views.js | HTML, escaped dynamic text, POST forms and SVG |
| public | Two explicit static assets, with no directory server |
| scripts | Operator-only bootstrap and backup |
| test | Temporary databases and loopback HTTP integration tests |

## Routes and boundaries

| Method | Path | Who can call it |
| --- | --- | --- |
| GET | / | Redirect to the appropriate entry point |
| GET | /style.css, /ui.js | Public presentation assets |
| GET, POST | /login | Guest form and credential check |
| GET, POST | /register | Guests when explicitly enabled |
| GET | /dashboard, /settings | Signed-in users |
| GET | /admin | Administrator with current database role |
| POST | /transfer, /theme | Current account only |
| POST | /password, /logout, /revoke | Current account only |

All POST requests require exact Origin and CSRF checks. Method overrides, wildcard file routes and cross-origin APIs are absent. Private page requests redirect to sign-in. Private writes without a session return 401 after request validation. Admin denials return 403. Unknown routes return 404.

## Data model

```text
users ───┬─< sessions    digest, created, seen
         ├─< transfers   (user_id, request, cents, occurred)
         └─< audit       actor, occurred, event
migrations               applied filenames
```

Users own their theme and credentials. An anonymous failed login has no actor. Each transfer adds cents to savings and subtracts the same cents from checking. Negative entries reverse the direction. The signed sum adjusts both starting balances. The original migration remains intact so existing databases can upgrade without losing data. Its legacy watchlist table is unused.

Migration filenames are sorted lexically. Add `002.sql`, `003.sql` and so on. Never edit applied migrations. Keep transaction control in the runner. Take a verified backup before schema changes. The migration runner uses BEGIN IMMEDIATE and rolls back the batch on failure. Its callback must remain synchronous.

## Costs and growth

SQLite WAL supports concurrent readers and a single writer. The synchronous API occupies the Node event loop during queries. Bound result sizes, measure latency, paginate real catalogs and move heavy imports to a worker. Use PostgreSQL when write contention or multiple application hosts justify it. Move rate limits and revocation semantics to shared infrastructure before scaling out.

Password hashing is intentionally expensive. Two concurrent jobs can consume around 256 MiB plus application overhead. Benchmark on the target host. A zero-dependency design still depends on Node, its bundled libraries, the OS and the proxy. Apply patches and rerun tests.

## Extension example

For a transfer detail page, bind the requested transfer ID and the session owner in the same query. Return 404 for missing or inaccessible records. Test with two users and verify that an administrator cannot inspect another person’s transfers.

Use separate, explicit routes if a future API needs JSON. Return only the fields the caller needs. Avoid sending upstream responses, error objects, arbitrary HTML or configuration to the client.
