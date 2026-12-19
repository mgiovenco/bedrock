// A new account has no transfer rows, so its net movement is zero.
export function netMovement(db, id) {
  // Read the column named net from the query result.
  const { net } = db
    // Sum signed transfers and use zero if the user has no history.
    .prepare('SELECT coalesce(sum(cents),0) AS net FROM transfers WHERE user_id=?')
    // Bind the user ID to the question mark and fetch the single result.
    .get(id)
  return net
}

// The same request ID on another account is independent.
export function alreadyRecorded(db, id, request) {
  return db.prepare('SELECT 1 FROM transfers WHERE user_id=? AND request=?').get(id, request)
}

// The service supplies a signed integer amount in cents.
export function recordTransfer(db, id, request, cents) {
  db.prepare('INSERT INTO transfers(user_id,request,occurred,cents) VALUES(?,?,?,?)').run(
    id,
    request,
    Date.now(),
    cents,
  )
}

// History is a window onto the ledger. Balances still use every transfer.
export function recentTransfers(db, id) {
  return db
    .prepare('SELECT occurred,cents FROM transfers WHERE user_id=? ORDER BY id DESC LIMIT 20')
    .all(id)
}
