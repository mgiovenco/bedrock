# Deploying and recovering Bedrock

These are example settings for a dedicated Ubuntu LTS server. Test on a staging hostname with disposable data first. The supplied Caddyfile assumes a direct internet connection to Caddy. A separate identity gateway changes the proxy trust boundary.

## 1. Prepare the host

Install a patched Node.js 26 runtime available at `/usr/bin/node`, [Caddy](https://caddyserver.com/docs/install) as a service and the SQLite CLI. Check `/usr/bin/node --version`. If you use a different system-wide location, update ExecStart. Avoid a home-directory runtime when ProtectHome is enabled.

Use a non-root operator with SSH keys. Test a second login and console recovery before tightening SSH policy. Restrict SSH to administrative networks. Permit public TCP 80 and 443 for direct Caddy hosting. Keep port 3000 private. Apply security updates and monitor storage, memory and certificate renewal.

Deploy a reviewed release to /opt/bedrock as root-owned read-only application code. Exclude .git, .env, databases, logs and backups. Run these commands once as an operator, replacing the domain and email.

```sh
cd /opt/bedrock
sudo useradd --system --home-dir /var/lib/bedrock --shell /usr/sbin/nologin bedrock
sudo install -d -o bedrock -g bedrock -m 700 /var/lib/bedrock /var/backups/bedrock
sudo install -o root -g bedrock -m 640 deploy/production.env.example /etc/bedrock.env
sudoedit /etc/bedrock.env
sudo install -m 644 deploy/bedrock.service /etc/systemd/system/bedrock.service
sudo -u bedrock /usr/bin/node --env-file=/etc/bedrock.env scripts/admin.js you@example.com
sudo systemctl daemon-reload
sudo systemctl enable --now bedrock
sudo systemctl status bedrock
```

Set ORIGIN to the exact public HTTPS origin with no trailing slash. Store any future provider keys outside Git in a restricted secret store. The current app needs no API keys or signing secret.

## 2. Terminate HTTPS

Point DNS to your server. Adapt the site block in `deploy/Caddyfile` to match ORIGIN and merge it into `/etc/caddy/Caddyfile`. Preserve any existing sites. Only enable long-lived HSTS on domains you intend to keep on HTTPS.

```sh
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
sudo journalctl -u bedrock -n 50 --no-pager
```

The [reverse proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) overwrites X-Real-IP with the remote peer address. It preserves the public Host for the HTTP upstream. Never use a file_server rooted at the application directory. Check HTTPS redirection, an unauthenticated redirect, the secure cookie flags, failed cross-origin submissions, logout and standard-user denial at /admin. Verify port 3000 cannot be reached externally.

## 3. Optional Cloudflare Access and MFA

For a personal terminal, protect the entire hostname, including assets and login. Configure a self-hosted Access application, allow only intended identities and require MFA at the identity provider. Keep app sessions and authorization enabled.

Prefer a named Cloudflare Tunnel with a private origin and no direct public origin ingress. Configure the tunnel to validate Access tokens for the correct team and application audience before forwarding, or install a maintained JWT validator at the origin. Verify signature, audience, issuer and expiration. A header containing an email address is insufficient. See [Cloudflare token validation](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/).

For this alternative, replace the public Caddy listener with a local-only listener behind the tunnel. Preserve the public Host and browser HTTPS origin. Only accept the provider client IP from the authenticated tunnel path, strip untrusted forwarding headers and set X-Real-IP at the last trusted hop. Otherwise all users may share a rate bucket or spoof their identity. Configure edge throttling and bypass caching for private responses. Confirm a direct request cannot bypass Access. This repository does not deploy a tunnel, implement SSO or validate Access assertions itself.

## 4. Back up online

Locally run `npm run backup`. On the server use the same environment as the service.

```sh
cd /opt/bedrock
sudo -u bedrock /usr/bin/node --env-file=/etc/bedrock.env scripts/backup.js /var/backups/bedrock
```

The command uses SQLite’s online backup API, removes sessions from the snapshot and runs integrity_check. Treat the entire destination as confidential, including interrupted backups. Never copy a live WAL-mode database file alone. Schedule backups with a systemd timer or your backup service. Encrypt snapshots before transferring them to separate storage, monitor failures and regularly rehearse restoration. A local copy alone does not protect against loss of the host.

## 5. Restore on a staging host first

Use an authenticated, decrypted snapshot. Confirm the expected release is installed. Substitute the correct path below. Take a fresh backup before replacing a live installation. The procedure preserves the previous state directory and keeps old WAL and SHM files separate.

```sh
snapshot=/var/backups/bedrock/bedrock-REPLACE.sqlite
sudo sqlite3 -readonly "$snapshot" 'PRAGMA integrity_check; SELECT count(*) FROM users;'
```

Continue only after the integrity check returns ok and the user count looks right. Stop other writers and backup jobs. Run the following as one shell block.

```sh
(
  set -eu
  sudo systemctl stop bedrock
  sudo mv -T /var/lib/bedrock "/var/lib/bedrock.previous.$(date +%s)"
  sudo install -d -o bedrock -g bedrock -m 700 /var/lib/bedrock
  sudo install -o bedrock -g bedrock -m 600 "$snapshot" /var/lib/bedrock/bedrock.sqlite
  sudo -u bedrock sqlite3 /var/lib/bedrock/bedrock.sqlite 'DELETE FROM sessions;'
  sudo systemctl start bedrock
  sudo systemctl status bedrock
)
```

Check the migration log, sign in again and verify a known watchlist and role. If anything fails, stop the service, keep the failed copy for diagnosis and restore the previous directory along with its matching code release. Restrict and expire old copies according to your retention policy.

## Release checklist

Run `npm test` on the exact release, review changes to migrations and authorization, snapshot data, deploy reviewed code, restart the service and perform the HTTPS smoke tests. Review the threat model in [SECURITY.md](SECURITY.md) before permitting public accounts.
