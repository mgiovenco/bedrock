import { showPage } from '../rendering/page.js'
import { activityHistory } from './adminService.js'

// The route has already verified that the current user is an administrator.
export function activity(context) {
  const events = activityHistory(context.db)
  return showPage(context, 'admin', { events })
}
