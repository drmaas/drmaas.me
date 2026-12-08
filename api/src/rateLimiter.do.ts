import { evaluateRateLimitWindow } from "./rate-limit-window";

export {
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_WINDOW_MS,
} from "./rate-limit-window";

export class RateLimiter {
  private state: DurableObjectState;

  constructor(state: DurableObjectState) {
    this.state = state;
  }

  async fetch(): Promise<Response> {
    const now = Date.now();
    const windowStart =
      (await this.state.storage.get<number>("windowStart")) ?? now;
    const count = (await this.state.storage.get<number>("count")) ?? 0;

    const result = evaluateRateLimitWindow({ now, windowStart, count });

    if (!result.allowed) {
      return Response.json(
        { error: "Too Many Requests" },
        {
          status: 429,
          headers: {
            "Retry-After": String(result.retryAfterSec),
          },
        },
      );
    }

    await this.state.storage.put("windowStart", result.windowStart);
    await this.state.storage.put("count", result.count);

    return Response.json({ allowed: true });
  }
}