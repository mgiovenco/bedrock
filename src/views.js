// Prepare display values here. All page markup lives under views/.
import { randomBytes } from 'node:crypto'
import { balances } from './bank.js'
import { render } from './templates.js'

// Sign-in and registration share a form with different labels and destinations.
export function login(csrf, register, enabled, notice = '') {
  return render('login', {
    title: register ? 'Create account' : 'Sign in',
    theme: 'light',
    action: register ? '/register' : '/login',
    autocomplete: register ? 'new-password' : 'current-password',
    alternateUrl: register ? '/login' : '/register',
    alternateLabel: register ? 'Back to sign in' : 'Create account',
    register, enabled, notice, csrf,
  })
}

// Keep calculations in cents and format dollars only for display.
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const money = (cents) => dollars.format(cents / 100)

function dashboard(db, user, { error, search }) {
  // Compute balances from the whole ledger before limiting the displayed rows.
  const { checking, savings } = balances(db, user.id)
  const recent = db
    .prepare('SELECT occurred,cents FROM transfers WHERE user_id=? ORDER BY id DESC LIMIT 20')
    .all(user.id)

  // An absent search means the user wants both transfer directions.
  const query = search?.trim().toLowerCase()
  const rows = recent
    .map((row) => ({
      direction: row.cents > 0 ? 'Checking → Savings' : 'Savings → Checking',
      date: new Date(row.occurred).toISOString().slice(0, 16).replace('T', ' '),
      amount: money(Math.abs(row.cents)),
    }))
    .filter((row) => !query || row.direction.toLowerCase().startsWith(query))

  // Distinguish an empty account from a search with no matching rows.
  let emptyMessage = ''
  if (!rows.length) {
    emptyMessage = recent.length ? 'No matching transfers.' : 'Your first transfer will appear here.'
  }

  return {
    checkingBalance: money(checking),
    savingsBalance: money(savings),
    totalBalance: money(checking + savings),
    // Each new form has its own ID so a retry cannot duplicate a transfer.
    request: randomBytes(16).toString('hex'),
    error: error ?? '',
    search: search ?? '',
    hasRows: rows.length > 0,
    rows,
    emptyMessage,
  }
}

// The settings form offers the opposite of the user's current theme.
function settings(db, user) {
  const { count } = db.prepare('SELECT count(*) AS count FROM sessions WHERE user_id=?').get(user.id)
  return { count, email: user.email, nextTheme: user.theme === 'light' ? 'dark' : 'light' }
}

// The router checks the admin role before requesting these audit events.
function admin(db) {
  const events = db
    .prepare(
      'SELECT occurred,email,event FROM audit LEFT JOIN users ON users.id=actor ORDER BY audit.id DESC LIMIT 50',
    )
    .all()
    .map((row) => ({
      date: new Date(row.occurred).toISOString(),
      email: row.email ?? 'Anonymous',
      event: row.event,
    }))
  return { events }
}

// Map authorized routes to fixed templates and the functions that prepare their data.
export function workspace(db, user, csrf, path, options) {
  const pages = {
    '/dashboard': { title: 'Accounts', file: 'dashboard', load: dashboard },
    '/settings': { title: 'Settings', file: 'settings', load: settings },
  }
  if (user.role === 'admin') {
    pages['/admin'] = { title: 'Admin', file: 'admin', load: admin }
  }

  // Mark the active link for assistive technology and the stylesheet.
  const links = Object.entries(pages).map(([url, page]) => ({
    url, name: page.title, current: url === path ? 'page' : 'false',
  }))
  const { title, file, load } = pages[path]
  return render(file, { title, links, csrf, theme: user.theme, ...load(db, user, options) })
}
