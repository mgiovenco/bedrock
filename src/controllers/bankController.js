import { randomBytes } from 'node:crypto'
import { Failure, redirect } from '../http.js'
import { balances, recentTransfers, transfer } from '../models/bankModel.js'
import { showPage } from '../rendering/page.js'

// Keep calculations in cents and format dollars only for display.
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const money = (cents) => dollars.format(cents / 100)

// GET /dashboard reads a filter from the URL without moving money.
export function dashboard(context) {
  const params = new URLSearchParams(context.req.url.split('?').slice(1).join('?'))
  const search = params.get('search')
  if (search && search.length > 64) {
    throw new Failure(400)
  }
  return showAccounts(context, { search })
}

// POST /transfer uses the owner from the session and redirects after success.
export function moveMoney(context) {
  const { db, user, form, res } = context
  const error = transfer(db, user.id, form)
  if (error) {
    return showAccounts(context, { error })
  }
  return redirect(res, '/dashboard')
}

// Both paths use the same HTML, including rejected transfers.
function showAccounts(context, { error, search }) {
  const { db, user } = context
  // Compute balances from the whole ledger before limiting the displayed rows.
  const { checking, savings } = balances(db, user.id)
  const recent = recentTransfers(db, user.id)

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

  return showPage(context, 'dashboard', {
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
  }, error ? 400 : 200)
}
