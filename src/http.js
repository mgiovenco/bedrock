// Distinguish expected HTTP failures from unexpected errors.
export class Failure extends Error {
  // Accept the HTTP status the handler should return.
  constructor(status) {
    // Initialize the built-in Error message with that number.
    super(String(status))
    // Keep the numeric code for the response.
    this.status = status
  }
}

// Set browser policies before sending a response.
export function headers(res) {
  // Walk through the header names and their values.
  for (const [key, value] of Object.entries({
    // Tell the browser where resources may come from.
    'Content-Security-Policy':
      // Block browser scripts while allowing the local stylesheet and form submissions.
      "default-src 'none'; script-src 'none'; style-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    // Ask the browser to respect declared content types.
    'X-Content-Type-Options': 'nosniff',
    // Send referrer information only within this origin.
    'Referrer-Policy': 'same-origin',
    // Block framing in browsers that support this older header.
    'X-Frame-Options': 'DENY',
    // Ask caches to avoid storing private pages.
    'Cache-Control': 'no-store',
    // Disable device features the demo never uses.
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  }))
    // Attach each policy to the outgoing response.
    res.setHeader(key, value)
}


// Read a form from the incoming request stream.
export async function readForm(req, origin) {
  // Reject forms from a different origin.
  if (req.headers.origin !== origin) {
    throw new Failure(403)
  }
  // Check the media type before any optional parameters.
  if (req.headers['content-type']?.split(';')[0] !== 'application/x-www-form-urlencoded') {
    // Reject unsupported encodings before reading the body.
    throw new Failure(415)
  }
  // Collect small buffers until the form is complete.
  const chunks = []
  // Track total bytes across all buffers.
  let size = 0
  // Wait for each piece of the request.
  for await (const part of req) {
    // Count its bytes before retaining it.
    size += part.length
    // Stop once the body exceeds 8 KiB.
    if (size > 8192) {
      throw new Failure(413)
    }
    // Save this piece for decoding.
    chunks.push(part)
  }
  // Join bytes before decoding so a character split across chunks stays intact.
  const params = new URLSearchParams(Buffer.concat(chunks).toString())
  // Reject duplicate names so each field has one unambiguous value.
  if (new Set(params.keys()).size !== params.size) {
    throw new Failure(400)
  }
  // Return a plain object such as form.amount.
  return Object.fromEntries(params)
}

// Send plain text unless the caller supplies another content type.
export function send(res, status, body, type = 'text/plain') {
  // Tell the browser the result code and how to decode the body.
  res.writeHead(status, { 'Content-Type': type + '; charset=utf-8' })
  // Write the body and finish the response.
  res.end(body)
}

// Send the browser to a different page.
export function redirect(res, url) {
  // A 303 asks the browser to follow up with a GET, even after a POST.
  res.writeHead(303, { Location: url })
  // Finish the redirect without a page body.
  res.end()
}
