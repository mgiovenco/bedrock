// Load the server-side balance calculation.
import { balances } from './bank.js'
// Generate a separate random identifier for each transfer form.
import { randomBytes } from 'node:crypto'

// Escape text before inserting it into HTML.
const esc = (s) =>
  // Convert the value to a string so the replacements work.
  String(s)
    // Handle ampersands first so later entities are not escaped twice.
    .replaceAll('&', '&amp;')
    // Prevent text from starting an HTML tag.
    .replaceAll('<', '&lt;')
    // Display the closing angle bracket literally.
    .replaceAll('>', '&gt;')
    // Keep double quotes inside a quoted attribute.
    .replaceAll('"', '&quot;')
    // Handle apostrophes as well.
    .replaceAll("'", '&#39;')

// Reuse the same mountain mark and name on public and private pages.
const brand = /* HTML */ `
  <div class="brand">
    <svg width="44" height="36" viewBox="0 0 48 38" aria-hidden="true">
      <path fill="currentColor" opacity=".55" d="M1 33 13 13l5 7L28 4l19 29Z" />
      <path fill="currentColor" d="M8 33 27 2l-3 17 7 14ZM28 24l7-5 11 14H34Z" />
      <path fill="#f4ffff" d="M18 17 27 2l9 15-7-4-3 6-3-5Z" />
      <path
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linejoin="round"
        d="M16 20 27 2l10 17"
      />
    </svg>
    Bedrock
  </div>
`

// Include the server's anti-forgery value when submitting a form.
const field = (csrf) => /* HTML */ `
  <input type="hidden" name="csrf" value="${csrf}" />
`

// Reuse a labeled password input with the right autocomplete hint.
const pass = (label, name, type) => /* HTML */ `
  <label>
    ${label}
    <input
      type="password"
      name="${name}"
      required
      autocomplete="${type}-password"
      maxlength="256"
    />
  </label>
`

// Wrap a page fragment in a complete document with a default light theme.
function page(title, body, theme = 'light') {
  // Use a multiline string so the browser receives HTML without the server code.
  return /* HTML */ `
    <!doctype html>
    <html lang="en" data-theme="${theme}">
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width,initial-scale=1" />
      <title>${esc(title)} · Bedrock</title>
      <link rel="stylesheet" href="/style.css" />
      <body>
        ${body}
      </body>
    </html>
  `
}

// Render the public form using flags for sign-up and the optional error message.
export function login(csrf, register, enabled, notice = '') {
  // Use the same wording for the heading and submit button.
  const title = register ? 'Create account' : 'Sign in'
  // Pass the title and form markup to the document wrapper.
  return page(
    // Supply the browser tab title.
    title,
    // The left panel explains the demo and the right panel contains the form.
    /* HTML */ `
      <main class="entry">
        <section class="intro">
          ${brand}
          <div>
            <small>BEDROCK / BANKING</small>
            <h1>
              Everyday
              <br />
              banking.
            </h1>
            <p>Explore checking and savings with simulated money.</p>
          </div>
          <small>DEMO &nbsp; / &nbsp; SYNTHETIC DATA</small>
        </section>
        <section class="access">
          <form method="post" action="/${register ? 'register' : 'login'}">
            <small>DEMO BANKING</small>
            <h2>${title}</h2>
            ${notice
              ? /* HTML */ `
                  <p role="alert">${esc(notice)}</p>
                `
              : ''}
            ${field(csrf)}
            <label>
              Email address
              <input
                required
                type="email"
                autocomplete="username"
                name="email"
                maxlength="254"
              />
            </label>
            ${pass('Password', 'password', register ? 'new' : 'current')}
            ${register ? '<p>Use 15–128 characters.</p>' : ''}
            <button>${title} &nbsp; →</button>
            ${enabled
              ? /* HTML */ `
                  <p>
                    <a href="/${register ? 'login' : 'register'}">
                      ${register ? 'Back to sign in' : 'Create account'}
                    </a>
                  </p>
                `
              : ''}
          </form>
        </section>
      </main>
    `,
  )
}

// Create one reusable formatter for US dollar amounts.
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
// Convert integer cents to dollars only for display.
const money = (cents) => dollars.format(cents / 100)

// Build the accounts screen from the signed-in account and any validation error.
function dashboard(db, user, csrf, { error, search }) {
  // Ask the banking module for both balances.
  const { checking, savings } = balances(db, user.id)
  // Query history separately so the display limit never affects balance calculations.
  const recent = db
    // Select only the two fields displayed, newest 20 entries first.
    .prepare('SELECT occurred,cents FROM transfers WHERE user_id=? ORDER BY id DESC LIMIT 20')
    // Bind the authenticated owner and return every matching row up to that limit.
    .all(user.id)
  // Filter only this user's latest 20 entries, just as the original page did.
  const query = search?.trim().toLowerCase()
  const rows = recent.filter((row) => {
    // An empty search leaves both directions visible.
    if (!query) {
      return true
    }
    // A single account name selects the source. Full direction labels also work.
    const direction = row.cents > 0 ? 'checking → savings' : 'savings → checking'
    return direction.startsWith(query)
  })
  // Render the summary, movement form and filterable history together.
  return /* HTML */ `
    <section class="cards">
      <article>
        <small>Checking</small>
        <h3>${money(checking)}</h3>
      </article>
      <article>
        <small>Savings</small>
        <h3>${money(savings)}</h3>
      </article>
      <article class="total">
        <small>Total balance</small>
        <h3>${money(checking + savings)}</h3>
      </article>
    </section>
    <article class="move">
      <h3>Move money</h3>
      ${error
        ? /* HTML */ `
            <p role="alert">${esc(error)}</p>
          `
        : ''}
      <form method="post" action="/transfer">
        ${field(csrf)}
        <input type="hidden" name="request" value="${randomBytes(16).toString('hex')}" />
        <label>
          Transfer direction
          <select name="from">
            <option value="checking">Checking → Savings</option>
            <option value="savings">Savings → Checking</option>
          </select>
        </label>
        <label>
          Amount (USD)
          <input name="amount" inputmode="decimal" placeholder="0.00" required maxlength="7" />
        </label>
        <button>Transfer</button>
      </form>
    </article>
    <article class="list">
      <div class="toolbar">
        <h3>Recent transfers</h3>
        <form method="get" action="/dashboard" role="search">
          <input
            aria-label="Filter by source account"
            name="search"
            type="search"
            placeholder="Checking or savings"
            maxlength="64"
            value="${esc(search ?? '')}"
          />
          <button>Search</button>
          <a href="/dashboard">Clear</a>
        </form>
      </div>
      ${rows.length
        ? /* HTML */ `
            <div class="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Direction</th>
                    <th>Date (UTC)</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows
                    .map(
                      (r) => /* HTML */ `
                        <tr>
                          <td>${r.cents > 0 ? 'Checking → Savings' : 'Savings → Checking'}</td>
                          <td>
                            ${new Date(r.occurred).toISOString().slice(0, 16).replace('T', ' ')}
                          </td>
                          <td>${money(Math.abs(r.cents))}</td>
                        </tr>
                      `,
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          `
        : ''}
      ${!rows.length
        ? `<p>${recent.length ? 'No matching transfers.' : 'Your first transfer will appear here.'}</p>`
        : ''}
    </article>
  `
}

// Show the signed-in user's account preferences and session controls.
function settings(db, user, csrf) {
  // Read this owner's stored session count from the column aliased as n.
  const count = db.prepare('SELECT count(*) AS n FROM sessions WHERE user_id=?').get(user.id).n
  // Use independent forms so each button submits just its own action.
  return /* HTML */ `
    <div class="settings">
      <article>
        <h3>Preferences</h3>
        <p>${esc(user.email)}</p>
        <form method="post" action="/theme">
          ${field(csrf)}
          <button name="theme" value="${user.theme === 'light' ? 'dark' : 'light'}">
            Switch to ${user.theme === 'light' ? 'dark' : 'light'} mode
          </button>
        </form>
        <h3>Sessions</h3>
        <p>Active sessions: ${count}</p>
        <form method="post" action="/revoke">
          ${field(csrf)}
          <button>Sign out everywhere</button>
        </form>
      </article>
      <article>
        <h3>Change password</h3>
        <p>Use 15–128 characters. Changing your password signs you out everywhere.</p>
        <form method="post" action="/password">
          ${field(csrf)} ${pass('Current password', 'current', 'current')}
          ${pass('New password', 'password', 'new')}
          <button>Update password</button>
        </form>
      </article>
    </div>
  `
}

// Render the activity page after the router has checked the admin role.
function admin(db) {
  // Read authentication and account events for the administrator.
  const events = db
    // Prepare a join that keeps events with no matching account.
    .prepare(
      // Include at most 50 recent events, using the account email when available.
      'SELECT occurred,email,event FROM audit LEFT JOIN users ON users.id=actor ORDER BY audit.id DESC LIMIT 50',
    )
    // Collect all rows from that bounded result.
    .all()
  // Render escaped event details and UTC timestamps in a table.
  return /* HTML */ `
    <article class="list">
      <h3>Recent activity</h3>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>Time (UTC)</th>
              <th>Account</th>
              <th>Event</th>
            </tr>
          </thead>
          <tbody>
            ${events
              .map(
                (e) => /* HTML */ `
                  <tr>
                    <td>${new Date(e.occurred).toISOString()}</td>
                    <td>${esc(e.email ?? 'Anonymous')}</td>
                    <td>${esc(e.event)}</td>
                  </tr>
                `,
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </article>
  `
}

// Assemble a private page using the authenticated user and selected route.
export function workspace(db, user, csrf, path, options) {
  // Start with links every signed-in user can see.
  const links = { '/dashboard': 'Accounts', '/settings': 'Settings' }
  // Show the admin link only for admins. The router enforces permission separately.
  if (user.role === 'admin') {
    links['/admin'] = 'Admin'
  }
  // Choose which page fragment to put under the shared navigation.
  const content =
    // Check the admin route first.
    path === '/admin'
      // Render account activity.
      ? admin(db)
      // Otherwise check the preferences route.
      : path === '/settings'
        // Render the settings forms.
        ? settings(db, user, csrf)
        // Fall back to the accounts view, including any transfer error.
        : dashboard(db, user, csrf, options)
  // Wrap the selected fragment in the standard document.
  return page(
    // Use the current navigation label for the title.
    links[path],
    // Render the shared header, sign-out form and selected content.
    /* HTML */ `
      <header>
        ${brand}
        <nav>
          ${Object.entries(links)
            .map(
              ([url, name]) => /* HTML */ `
                <a href="${url}" ${url === path ? 'aria-current="page"' : ''}>${name}</a>
              `,
            )
            .join('')}
        </nav>
        <form action="/logout" method="post">
          ${field(csrf)}
          <button class="quiet">Sign out</button>
        </form>
      </header>
      <main class="workspace">
        <small>DEMO BANKING &nbsp; / &nbsp; SIMULATED FUNDS</small>
        <h2>${links[path]}</h2>
        ${content}
        <p>Practice account only. No real money moves.</p>
      </main>
    `,
    // Apply this user's stored theme to the document.
    user.theme,
  )
}
