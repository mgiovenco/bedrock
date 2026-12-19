// Read a fixed set of local templates once when Node loads this module.
import { readFileSync } from 'node:fs'

// File names come from this list alone. Browser requests cannot select a file path.
const templates = new Map()
for (const file of [
  '../authentication/login.html',
  '../banking/dashboard.html',
  '../settings/settings.html',
  '../admin/admin.html',
  '../../views/layout.html',
  '../../views/partials/brand.html',
  '../../views/partials/header.html',
  '../../views/partials/footer.html',
  '../../views/partials/csrf.html',
]) {
  // Use the filename as the template name, regardless of the feature folder.
  const name = file.split('/').pop().replace('.html', '')
  const url = new URL(file, import.meta.url)
  templates.set(name, readFileSync(url, 'utf8').trim())
}

// Escape text and quoted attribute values before inserting them into the page.
function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

// Match a section and its closing name, or a single include or value.
// Nested sections must use different names, as in hasRows and rows.
const marker = /{{#(\w+)}}([\s\S]*?){{\/\1}}|{{(>?)(\w+)}}/g

// Only recurse into template source. Text supplied by a user is never parsed again.
function fill(source, data, page) {
  return source.replace(marker, (match, section, inner, prefix, name) => {
    // {{>header}} includes a shared fragment. The router chooses the content page.
    if (prefix === '>') {
      const file = name === 'content' ? page : name
      if (!templates.has(file)) {
        throw Error('Unknown template ' + file)
      }
      return fill(templates.get(file), data, page)
    }

    // Stop on misspelled fields instead of silently producing an incomplete page.
    const key = section || name
    if (!Object.hasOwn(data, key) || data[key] == null) {
      throw Error('Missing template value ' + key)
    }
    const value = data[key]

    // {{title}} always means escaped text. There is no raw HTML placeholder.
    if (!section) {
      return escapeHtml(value)
    }

    // {{#rows}} repeats the enclosed markup once for each record.
    if (Array.isArray(value)) {
      return value.map((row) => fill(inner, row, page)).join('')
    }
    // {{#notice}} includes the enclosed markup only when a notice exists.
    return value ? fill(inner, data, page) : ''
  })
}

// Every response starts with the same document and stylesheet.
export function render(page, data) {
  const guest = page === 'login'
  return fill(templates.get('layout'), { ...data, guest, signedIn: !guest }, page)
}
