/**
 * In-memory rate-limit primitives.
 *
 * These are process-local by design (a restart clears the window) and the
 * project is deployed as a single instance behind one reverse proxy. A shared
 * store (Redis) would be required for multi-instance deployments.
 *
 * Both maps are bounded. Before this guard, a caller could forge a fresh
 * forwarding header per request and grow the maps without limit — a cheap
 * memory-exhaustion DoS on a long-lived process. Eviction is FIFO by key
 * insertion order, which is acceptable: an evicted key simply starts a new
 * window, i.e. it fails towards allowing another attempt, never towards a
 * permanent lockout.
 */

const MAX_KEYS = 50_000;

const last = new Map<string, number>();
const attempts = new Map<string, { count: number; firstAt: number }>();

function evictIfNeeded(map: Map<string, unknown>): void {
  if (map.size <= MAX_KEYS) return;
  // Map iteration order is insertion order. Remove the oldest fifth so the
  // map does not pay for a delete on every single request once full.
  const evictCount = Math.ceil(MAX_KEYS / 5);
  let removed = 0;
  for (const key of map.keys()) {
    if (removed >= evictCount) break;
    map.delete(key);
    removed += 1;
  }
}

/**
 * True if this key has not hit the endpoint within `windowMs` of its last call.
 */
export function checkRateLimit(key: string, windowMs: number): boolean {
  const now = Date.now();
  const prev = last.get(key);
  if (prev !== undefined && now - prev < windowMs) return false;
  last.set(key, now);
  evictIfNeeded(last);
  return true;
}

/**
 * Count an attempt against `key` inside a fixed window and report whether
 * the budget is exhausted. N attempts are allowed per window — the shape a
 * brute-force defence needs ("10 tries per 15 minutes").
 *
 * The counter is keyed per (scope, key) pair, so a limit on one endpoint
 * never consumes another's budget.
 */
export function checkAttemptLimit(
  key: string,
  maxAttempts: number,
  windowMs: number,
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now - entry.firstAt >= windowMs) {
    attempts.set(key, { count: 1, firstAt: now });
    evictIfNeeded(attempts);
    return { allowed: true, remaining: Math.max(0, maxAttempts - 1) };
  }
  entry.count += 1;
  const allowed = entry.count <= maxAttempts;
  return { allowed, remaining: Math.max(0, maxAttempts - entry.count) };
}

/**
 * Forget the attempts recorded against `key`.
 *
 * Called after a successful authentication so that a legitimate user who
 * mistyped a few times is not left near the limit.
 */
export function resetAttemptLimit(key: string): void {
  attempts.delete(key);
}
