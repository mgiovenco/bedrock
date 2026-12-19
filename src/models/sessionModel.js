// The database only receives a digest of the secret in the browser cookie.
export function insert(db, digest, id, now) {
  db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(digest, id, now, now)
}

// Require both a recent visit and an unexpired original login.
export function findUser(db, digest, seenAfter, createdAfter) {
  return db
    .prepare(
      `SELECT users.id, email, role, theme FROM sessions JOIN users ON users.id = user_id
       WHERE digest = ? AND seen > ? AND created > ?`,
    )
    .get(digest, seenAfter, createdAfter)
}

// Refresh only the last visit. The original login time stays fixed.
export function touch(db, digest) {
  db.prepare('UPDATE sessions SET seen=? WHERE digest=?').run(Date.now(), digest)
}

// Settings shows how many browser sessions belong to this account.
export function count(db, id) {
  return db.prepare('SELECT count(*) AS n FROM sessions WHERE user_id=?').get(id).n
}

// Cleanup removes rows that have passed either time limit.
export function expire(db, seenBefore, createdBefore) {
  db.prepare('DELETE FROM sessions WHERE seen<=? OR created<=?').run(seenBefore, createdBefore)
}

// Ordinary logout ends one session. Global sign-out ends them all.
export function remove(db, digest) {
  db.prepare('DELETE FROM sessions WHERE digest=?').run(digest)
}

export function removeAll(db, id) {
  db.prepare('DELETE FROM sessions WHERE user_id=?').run(id)
}
