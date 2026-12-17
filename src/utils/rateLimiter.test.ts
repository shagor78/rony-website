import test from 'node:test';
import assert from 'node:assert/strict';
import { SlidingWindowRateLimiter } from './rateLimiter.ts';

test('SlidingWindowRateLimiter allows up to maxRequests then blocks until window expires', () => {
  const limiter = new SlidingWindowRateLimiter(3, 60_000);
  const ip = '192.0.2.10';

  assert.equal(limiter.consume(ip, 1000).allowed, true);
  assert.equal(limiter.consume(ip, 2000).allowed, true);
  const third = limiter.consume(ip, 3000);
  assert.equal(third.allowed, true);
  assert.equal(third.remaining, 0);

  const blocked = limiter.consume(ip, 4000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds > 0);

  // After window slides past 1000 + 60_000
  const allowedAfter = limiter.consume(ip, 62_000);
  assert.equal(allowedAfter.allowed, true);
});
