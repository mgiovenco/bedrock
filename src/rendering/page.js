import { render } from './templates.js'
import { send } from '../http.js'

// Build navigation from the same page names used to select the active title.
export function showPage({ user, csrf, res }, page, data, status = 200) {
  const pages = { dashboard: 'Accounts', settings: 'Settings' }
  if (user.role === 'admin') {
    pages.admin = 'Admin'
  }
  const links = Object.entries(pages).map(([key, name]) => ({
    url: '/' + key,
    name,
    current: key === page ? 'page' : 'false',
  }))

  // Combine shared layout fields with the controller's page-specific values.
  const html = render(page, { title: pages[page], theme: user.theme, csrf, links, ...data })
  return send(res, status, html, 'text/html')
}
