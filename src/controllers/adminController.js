import { recentEvents } from '../models/auditModel.js'
import { showPage } from '../rendering/page.js'

// The admin route permits a read-only view of the latest account events.
export function activity(context) {
  const events = recentEvents(context.db).map((row) => ({
    date: new Date(row.occurred).toISOString(),
    email: row.email ?? 'Anonymous',
    event: row.event,
  }))
  return showPage(context, 'admin', { events })
}
