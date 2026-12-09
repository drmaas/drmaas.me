import { describe, expect, it } from "vitest";
import {
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_WINDOW_MS,
  evaluateRateLimitWindow,
} from "./rate-limit-window";

const windowStart = 1_000_000;

describe("evaluateRateLimitWindow", () => {
  it("allows requests under the cap", () => {
    const result = evaluateRateLimitWindow({
      now: windowStart + 1,
      windowStart,
      count: 0,
    });
    expect(result).toEqual({
      allowed: true,
      windowStart,
      count: 1,
    });
  });

  it("allows the 10th request when count is 9", () => {
    const result = evaluateRateLimitWindow({
      now: windowStart + 1,
      windowStart,
      count: RATE_LIMIT_MAX_REQUESTS - 1,
    });
    expect(result).toEqual({
      allowed: true,
      windowStart,
      count: RATE_LIMIT_MAX_REQUESTS,
    });
  });

  it("denies the 11th request with Retry-After at least 1", () => {
    const now = windowStart + 1;
    const result = evaluateRateLimitWindow({
      now,
      windowStart,
      count: RATE_LIMIT_MAX_REQUESTS,
    });
    expect(result.allowed).toBe(false);
    if (!result.allowed) {
      expect(result.retryAfterSec).toBeGreaterThanOrEqual(1);
      const expected = Math.max(
        Math.ceil((windowStart + RATE_LIMIT_WINDOW_MS - now) / 1000),
        1,
      );
      expect(result.retryAfterSec).toBe(expected);
    }
  });

  it("resets count when the window has elapsed", () => {
    const now = windowStart + RATE_LIMIT_WINDOW_MS;
    const result = evaluateRateLimitWindow({
      now,
      windowStart,
      count: RATE_LIMIT_MAX_REQUESTS,
    });
    expect(result).toEqual({
      allowed: true,
      windowStart: now,
      count: 1,
    });
  });

  it("rolls the window at now === windowStart + windowMs", () => {
    const now = windowStart + RATE_LIMIT_WINDOW_MS;
    const result = evaluateRateLimitWindow({
      now,
      windowStart,
      count: 5,
    });
    expect(result).toEqual({
      allowed: true,
      windowStart: now,
      count: 1,
    });
  });
});