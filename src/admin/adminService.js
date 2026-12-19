import { recentEvents } from './auditRepository.js'

// Expose only the three values displayed in the activity table.
export function activityHistory(db) {
  return recentEvents(db).map((row) => ({
    date: new Date(row.occurred).toISOString(),
    email: row.email ?? 'Anonymous',
    event: row.event,
  }))
}
