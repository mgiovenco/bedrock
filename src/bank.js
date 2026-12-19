import { transaction } from './store.js'

// Positive entries move cents into savings. The two accounts always sum to $3,500.
export function balances(db, id) {
  const { net } = db
    .prepare('SELECT coalesce(sum(cents),0) AS net FROM transfers WHERE user_id=?')
    .get(id)
  return { checking: 250000 - net, savings: 100000 + net }
}

export function transfer(db, id, { amount, from, request }) {
  if (!['checking', 'savings'].includes(from) || !/^[a-f0-9]{32}$/.test(request))
    return 'Refresh the page and choose an account.'

  // Parse whole dollars and cents separately to avoid floating-point rounding.
  const parts = /^(\d{1,4})(?:\.(\d{1,2}))?$/.exec(amount)
  if (!parts) return 'Enter a dollar amount such as 25.50.'
  const cents = Number(parts[1]) * 100 + Number((parts[2] || '').padEnd(2, '0'))
  if (!cents) return 'Enter an amount greater than zero.'

  // Check for a repeated submission and available funds in one transaction.
  return transaction(db, () => {
    if (db.prepare('SELECT 1 FROM transfers WHERE user_id=? AND request=?').get(id, request))
      return
    if (cents > balances(db, id)[from]) return 'There is not enough money in that account.'
    db.prepare('INSERT INTO transfers(user_id,request,occurred,cents) VALUES(?,?,?,?)').run(
      id,
      request,
      Date.now(),
      from === 'checking' ? cents : -cents,
    )
  })
}
