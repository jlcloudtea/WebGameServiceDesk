/**
 * Simple in-memory rate limiter for serverless functions.
 */

const requestMap = new Map<string, { count: number; resetAt: number }>()
const MAX_REQUESTS = 10
const WINDOW_MS = 60_000 // 1 minute

export function checkRateLimit(key: string): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now()
  const entry = requestMap.get(key)

  if (!entry || now > entry.resetAt) {
    requestMap.set(key, { count: 1, resetAt: now + WINDOW_MS })
    return { allowed: true, retryAfterMs: 0 }
  }

  if (entry.count >= MAX_REQUESTS) {
    return { allowed: false, retryAfterMs: entry.resetAt - now }
  }

  entry.count++
  return { allowed: true, retryAfterMs: 0 }
}

const MAX_ROOMS = 50
const MAX_PLAYERS_PER_ROOM = 6

export { MAX_ROOMS, MAX_PLAYERS_PER_ROOM }
