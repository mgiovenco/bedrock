import { transaction } from './database.js'

// Positive entries move cents into savings. The two accounts always sum to $3,500.
// Calculate both balances for one authenticated user.
export function balances(db, id) {
  // No previous transfers means zero net movement.
  const { net } = db
    .prepare('SELECT coalesce(sum(cents),0) AS net FROM transfers WHERE user_id=?')
    .get(id)
  // Subtract the same cents from checking that savings receives.
  return { checking: 250000 - net, savings: 100000 + net }
}

// Unpack the form separately from the owner ID supplied by the server.
export function transfer(db, id, { amount, from, request }) {
  // Accept only the two account names and a 32-character hexadecimal request ID.
  if (!['checking', 'savings'].includes(from) || !/^[a-f0-9]{32}$/.test(request)) {
    // A malformed form needs a fresh submission.
    return 'Refresh the page and choose an account.'
  }

  // Parse whole dollars and cents separately to avoid floating-point rounding.
  // Capture one to four dollar digits and up to two optional fractional digits.
  const parts = /^(\d{1,4})(?:\.(\d{1,2}))?$/.exec(amount)
  // Reject signs, exponents, extra decimal places and missing dollars.
  if (!parts) {
    return 'Enter a dollar amount such as 25.50.'
  }
  // For example, 12.5 becomes 1200 plus 50 cents because padEnd supplies the last zero.
  const cents = Number(parts[1]) * 100 + Number((parts[2] || '').padEnd(2, '0'))
  // Zero would leave both balances unchanged.
  if (!cents) {
    return 'Enter an amount greater than zero.'
  }

  // Check for a repeated submission and available funds in one transaction.
  // Reserve the SQLite write transaction before checking the balance.
  return transaction(db, () => {
    // Look for an earlier transfer with this user and form ID.
    const previous = db
      .prepare('SELECT 1 FROM transfers WHERE user_id=? AND request=?')
      .get(id, request)
    if (previous) {
      // Treat a repeat as already completed without inserting another row.
      return
    }
    // Use the selected source balance as the spending limit.
    if (cents > balances(db, id)[from]) {
      return 'There is not enough money in that account.'
    }
    // Moving out of checking adds to savings. Reversing the direction subtracts.
    const signedCents = from === 'checking' ? cents : -cents
    db.prepare('INSERT INTO transfers(user_id,request,occurred,cents) VALUES(?,?,?,?)')
      .run(id, request, Date.now(), signedCents)
  })
}

// History is a window onto the ledger. Balances still use every transfer.
export function recentTransfers(db, id) {
  return db
    .prepare('SELECT occurred,cents FROM transfers WHERE user_id=? ORDER BY id DESC LIMIT 20')
    .all(id)
}
