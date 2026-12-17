export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export class SlidingWindowRateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly hits = new Map<string, number[]>();

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  consume(key: string, now: number = Date.now()): RateLimitResult {
    const windowStart = now - this.windowMs;
    const existing = (this.hits.get(key) ?? []).filter((ts) => ts > windowStart);

    if (existing.length >= this.maxRequests) {
      const oldest = existing[0] ?? now;
      const retryAfterMs = Math.max(1000, oldest + this.windowMs - now);
      this.hits.set(key, existing);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      };
    }

    existing.push(now);
    this.hits.set(key, existing);

    // Prevent unbounded memory growth across ephemeral clients
    if (this.hits.size > 5000) {
      for (const [k, timestamps] of this.hits.entries()) {
        if (timestamps.every((t) => t <= windowStart)) {
          this.hits.delete(k);
        }
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - existing.length),
      retryAfterSeconds: 0,
    };
  }
}
