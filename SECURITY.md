# Security model

## Scope

Designed for one trusted host and a small group. Choose a private repository and leave registration disabled for internal dashboards. A template cannot guarantee security for a deployed application. No independent audit is implied.

## Implemented controls

- A random 32-byte opaque session ID is issued after successful authentication. SQLite stores its SHA-256 digest. The cookie is HttpOnly, host-only, Path=/ and SameSite=Strict. Production also uses Secure and the __Host- prefix. Development cookies are for loopback HTTP only.
- Sessions expire after 30 idle minutes or eight hours total. Every private request checks both deadlines. A periodic request-triggered sweep removes stale rows. Logout invalidates one session. Password replacement and Sign out everywhere invalidate all sessions for that account. Roles are read on each request.
- Login and registration use a random guest cookie and matching hidden field. Signed-in forms use a digest derived from the random session ID with a distinct prefix. The server also enforces the exact Origin, rejects duplicate fields and limits URL-encoded forms to 8 KiB. Never move mutations to GET.
- Passwords use scrypt with N=131072, r=8, p=1, a random salt and a 64-byte result. Only a versioned record is stored. Unknown accounts still run the KDF. Passwords accept 15–128 Unicode code points. The server compares derived keys in constant time and rechecks credentials or session validity after async work.
- Browser-supplied owner IDs and roles have no authority. The watchlist key includes the session owner. Symbols and preference values use allowlists. SQL parameters carry values. Only trusted local migrations supply SQL text.
- A restrictive Content Security Policy permits same-origin scripts, CSS, images and form destinations. Framing, plugins by default and base URL overrides are blocked. Dynamic text is escaped. Private responses are marked no-store. Same-origin referrers preserve Origin on HTML POSTs. There is no permissive CORS policy.
- Per-minute fixed windows limit each IP to 240 requests, each user to 180 and each IP to 12 guest form submissions. An account has eight credential attempts per five minutes. Five password changes per account per five minutes are permitted. At most two KDFs run concurrently. These in-process limits reset on restart.
- Audit records cover creation, successful and failed login, logout, password changes and global revocation. The admin screen shows the latest 50 records. It does not display passwords, session material or watchlists.

## Deployment responsibilities

- Protect the origin and verify the chain of reverse proxies. Never trust arbitrary forwarded identity headers. Production requires X-Real-IP set by the sole local trusted proxy. Loopback binding assumes untrusted local users cannot access this host.
- Add MFA at the identity provider for sensitive deployments. The application itself has password authentication only. Before open registration, add email verification, compromised-password checks, secure recovery and abuse controls. Registration does not establish email ownership.
- A stolen session can be replayed until revoked or expired. HttpOnly limits script access to cookie values. XSS can still act as the user. Avoid raw HTML injection, remote assets and user-authored scripts.
- Authenticated users can inspect returned data and infer patterns. Add provider quotas, export restrictions and monitoring if the data is valuable. Honor market data licensing.
- Review capacity limits, disk encryption, incident alerting and log retention. Do not collect request bodies, raw cookies, passwords or secrets. Audit rows include personal information. Set a retention policy and restrict backups.
- Dependency minimization is a design choice. Prefer reviewed libraries or an identity provider when adding MFA, OAuth, password recovery or signed-token validation. Never implement those protocols from scratch merely to avoid dependencies.

## Incident response

Restrict access at the edge, preserve relevant evidence and identify affected accounts. To revoke every session, stop the service, use a trusted SQLite client to run `DELETE FROM sessions;` against the application database, then restart after fixing the cause. Rotate compromised secrets and review sign-ins. Session deletion does not repair a disclosed password.

Report suspected vulnerabilities privately to the repository owner. Use private vulnerability reporting if enabled. Do not publish credentials, customer data or active exploits in public issues.

## Design references

[OWASP sessions](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) · [Password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) · [Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
