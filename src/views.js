import { balances } from './bank.js'
import { randomBytes } from 'node:crypto'

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')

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

const field = (csrf) => /* HTML */ `
  <input type="hidden" name="csrf" value="${csrf}" />
`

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

function page(title, body, theme = 'light') {
  return /* HTML */ `
    <!doctype html>
    <html lang="en" data-theme="${theme}">
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width,initial-scale=1" />
      <title>${esc(title)} · Bedrock</title>
      <link rel="stylesheet" href="/style.css" />
      <script defer src="/ui.js"></script>
      <body>
        ${body}
      </body>
    </html>
  `
}

export function login(csrf, register, enabled, notice = '') {
  const title = register ? 'Create account' : 'Sign in'
  return page(
    title,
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

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const money = (cents) => dollars.format(cents / 100)

function dashboard(db, user, csrf, error) {
  const { checking, savings } = balances(db, user.id)
  const rows = db
    .prepare('SELECT occurred,cents FROM transfers WHERE user_id=? ORDER BY id DESC LIMIT 20')
    .all(user.id)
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
        <input
          aria-label="Filter transfers"
          type="search"
          placeholder="Filter by direction"
          hidden
        />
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
      <p id="empty" ${rows.length ? 'hidden' : ''}>
        ${rows.length ? 'No matching transfers.' : 'Your first transfer will appear here.'}
      </p>
    </article>
  `
}

function settings(db, user, csrf) {
  const count = db.prepare('SELECT count(*) AS n FROM sessions WHERE user_id=?').get(user.id).n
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

function admin(db) {
  const events = db
    .prepare(
      'SELECT occurred,email,event FROM audit LEFT JOIN users ON users.id=actor ORDER BY audit.id DESC LIMIT 50',
    )
    .all()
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

export function workspace(db, user, csrf, path, error) {
  const links = { '/dashboard': 'Accounts', '/settings': 'Settings' }
  if (user.role === 'admin') links['/admin'] = 'Admin'
  const content =
    path === '/admin'
      ? admin(db)
      : path === '/settings'
        ? settings(db, user, csrf)
        : dashboard(db, user, csrf, error)
  return page(
    links[path],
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
    user.theme,
  )
}
