// Record an account event. The ID can be null for an unknown visitor.
export function audit(db, id, event) {
  // Bind the timestamp, actor and event name as SQL values.
  db.prepare('INSERT INTO audit(occurred,actor,event) VALUES(?,?,?)').run(Date.now(), id, event)
}

// A left join keeps anonymous sign-in failures in the results.
export function recentEvents(db) {
  return db
    .prepare(
      'SELECT occurred,email,event FROM audit LEFT JOIN users ON users.id=actor ORDER BY audit.id DESC LIMIT 50',
    )
    .all()
}
