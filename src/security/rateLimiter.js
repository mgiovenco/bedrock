import { Failure } from '../http.js'

// Single-process, bounded fixed-window budgets.
// Build an independent request counter for one server.
export function limiter() {
  // Remember counts and expiry times by caller-defined key.
  const buckets = new Map()
  // Return a function that keeps access to this Map.
  return (key, max, ms) => {
    // Use the current time to decide whether a window expired.
    const now = Date.now()
    // Look up the counter for this address, user or action.
    let b = buckets.get(key)
    // Start a new window if needed.
    if (!b || b.until <= now) {
      // Avoid an unbounded number of distinct keys.
      if (buckets.size >= 10000) {
        // Free expired entries when the map fills.
        for (const [k, v] of buckets) if (v.until <= now) {
          buckets.delete(k)
        }
        // Reject further allocations if no space was freed.
        if (buckets.size >= 10000) {
          throw new Failure(429)
        }
      }
      // Start counting at zero and fix the end time.
      b = { count: 0, until: now + ms }
      // Keep the new counter for subsequent requests.
      buckets.set(key, b)
    }
    // Count this request first and reject it if it exceeds the allowance.
    if (++b.count > max) {
      throw new Failure(429)
    }
  }
}
