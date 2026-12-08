/** Per-IP fixed window: burst beyond this returns 429 until the window rolls. */
export const RATE_LIMIT_MAX_REQUESTS = 10;
export const RATE_LIMIT_WINDOW_MS = 60_000;

export type RateLimitWindowInput = {
  now: number;
  windowStart: number;
  count: number;
};

export type RateLimitWindowAllow = {
  allowed: true;
  windowStart: number;
  count: number;
};

export type RateLimitWindowDeny = {
  allowed: false;
  retryAfterSec: number;
};

export type RateLimitWindowResult = RateLimitWindowAllow | RateLimitWindowDeny;

export function evaluateRateLimitWindow(
  input: RateLimitWindowInput,
): RateLimitWindowResult {
  const { now } = input;
  let windowStart = input.windowStart;
  let count = input.count;

  if (now - windowStart >= RATE_LIMIT_WINDOW_MS) {
    windowStart = now;
    count = 0;
  }

  if (count >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.ceil(
      (windowStart + RATE_LIMIT_WINDOW_MS - now) / 1000,
    );
    return {
      allowed: false,
      retryAfterSec: Math.max(retryAfterSec, 1),
    };
  }

  return {
    allowed: true,
    windowStart,
    count: count + 1,
  };
}