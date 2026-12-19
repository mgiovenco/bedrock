import assert from 'node:assert/strict'
// Create and remove isolated test folders.
import { mkdtempSync, rmSync } from 'node:fs'
// Find the system temporary folder.
import { tmpdir } from 'node:os'
// Combine path components on any supported OS.
import { join } from 'node:path'
// Generate throwaway credentials.
import { randomUUID } from 'node:crypto'
// Wait for an event as a promise.
import { once } from 'node:events'
// Use the real SQLite helpers on temporary data.
import { openStore } from '../src/database.js'
// Start the same server the learner runs locally.
import { app } from '../src/app.js'

// Make a fresh password for this test run.
export const password = randomUUID()

// Build a temporary application for one test.
export async function setup(t, fetchRateData = async () => Response.error()) {
  // Give this test a unique folder so it cannot modify the learner's data.
  const dir = mkdtempSync(join(tmpdir(), 'bedrock-'))
  // Create its tables from the real schema.
  const db = openStore(dir)
  // Allow registration unless a test disables it.
  const cfg = { register: true }
  // Connect the handler to this temporary database.
  const server = app(db, cfg, fetchRateData)
  // Let the operating system choose a free local port.
  server.listen(0, '127.0.0.1')
  // Wait until the server is ready before making requests.
  await once(server, 'listening')
  // Schedule cleanup even when an assertion fails.
  t.after(async () => {
    // Wait for pending requests to finish.
    await new Promise((done) => server.close(done))
    // Release the SQLite file handle.
    db.close()
    // Remove only the temporary folder created by this test.
    rmSync(dir, { recursive: true, force: true })
  })
  // Share the actual port with both client and server.
  const origin = (cfg.origin = 'http://127.0.0.1:' + server.address().port)
  // Model one browser with its own cookie and hidden token.
  function client() {
    // Start without an anti-forgery token.
    let csrf = '',
      // Start without a session.
      cookie = ''
    // Allow optional form data and header overrides.
    async function request(path, data, extra = {}) {
      // Send the current cookie and origin unless overridden.
      const headers = { cookie, origin, ...extra }
      // Make a real HTTP request to the test server.
      const r = await fetch(origin + path, {
        // Inspect redirect status codes before following them.
        redirect: 'manual',
        // Attach the test browser's headers.
        headers,
        // Sending form data selects POST and includes the current form token.
        ...(data ? { method: 'POST', body: new URLSearchParams({ csrf, ...data }) } : {}),
      })
      // Read the response body as text.
      const html = await r.text()
      // Inspect the first cookie issued by the server.
      const fresh = r.headers.getSetCookie()[0]
      // Remember only its name and value for the next request.
      if (fresh) {
        cookie = fresh.split(';')[0]
      }
      // Extract the next form token when the page contains one.
      csrf = html.match(/name="csrf" value="(\w+)"/)?.[1] ?? csrf
      // Return everything needed for assertions.
      return { html, status: r.status, headers: r.headers, cookie, csrf }
    }
    // Simulate a sign-in using the default or supplied password.
    async function login(email, pass = password) {
      // Visit the page to collect a guest token.
      await request('/login')
      // Submit the credentials.
      const r = await request('/login', { email, password: pass })
      // Expect the server to redirect after success.
      assert.equal(r.status, 303)
      // Follow the redirect with the new cookie.
      const page = await request('/dashboard')
      // Confirm the private page loaded.
      assert.equal(page.status, 200)
      // Expose the dashboard for later checks.
      return page
    }
    // Give callers the two browser actions while keeping cookie state private.
    return { request, login }
  }
  // Return the test resources and browser factory.
  return { dir, db, cfg, client }
}
