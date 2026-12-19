// Only the owner from the session can be the target of these updates.
export function changePassword(db, id, hash) {
  db.prepare('UPDATE users SET password=? WHERE id=?').run(hash, id)
}

export function saveTheme(db, id, theme) {
  db.prepare('UPDATE users SET theme=? WHERE id=?').run(theme, id)
}
