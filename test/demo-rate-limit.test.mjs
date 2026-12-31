import assert from "node:assert/strict";
import test from "node:test";

import { registerTestLoader } from "./helpers/register-test-loader.mjs";

registerTestLoader();
const { clientIp, createRateLimiter } = await import("../lib/demo.js");

test("clientIp prefers x-real-ip over client-controlled forwarding headers", () => {
  const headers = new Headers({
    "x-real-ip": "203.0.113.10",
    "x-forwarded-for": "198.51.100.1, 192.0.2.1",
  });
  assert.equal(clientIp(headers), "203.0.113.10");
});

test("clientIp falls back to the rightmost Vercel or forwarded IP", () => {
  assert.equal(
    clientIp(new Headers({ "x-vercel-forwarded-for": "198.51.100.1, 203.0.113.20" })),
    "203.0.113.20",
  );
  assert.equal(
    clientIp(new Headers({ "x-forwarded-for": "198.51.100.1, 192.0.2.1, 203.0.113.30" })),
    "203.0.113.30",
  );
  assert.equal(clientIp(new Headers()), "local");
});

test("rateLimited enforces the sliding window and expires entries", () => {
  const limiter = createRateLimiter();
  const ip = "203.0.113.40";
  const start = 1_000_000;

  for (let i = 0; i < 15; i += 1) {
    assert.equal(limiter.rateLimited(ip, 15, 60_000, start), false);
  }
  assert.equal(limiter.rateLimited(ip, 15, 60_000, start), true);
  assert.equal(limiter.rateLimited(ip, 15, 60_000, start + 59_999), true);
  assert.equal(limiter.rateLimited(ip, 15, 60_000, start + 60_000), false);
});

test("rateLimited evicts expired keys instead of growing without bound", () => {
  const limiter = createRateLimiter();
  limiter.rateLimited("old-ip", 15, 1_000, 0);
  assert.equal(limiter.size(), 1);

  limiter.rateLimited("new-ip", 15, 1_000, 1_001);
  assert.equal(limiter.size(), 1);
});

test("rateLimited caps the number of tracked keys", () => {
  const limiter = createRateLimiter({ maxTrackedIps: 2 });
  limiter.rateLimited("one", 15, 60_000, 0);
  limiter.rateLimited("two", 15, 60_000, 1);
  limiter.rateLimited("three", 15, 60_000, 2);
  assert.equal(limiter.size(), 2);
});

test("rateLimited keeps a busy key when the size cap evicts another", () => {
  const limiter = createRateLimiter({ maxTrackedIps: 2 });
  limiter.rateLimited("busy", 2, 60_000, 0);
  limiter.rateLimited("quiet", 2, 60_000, 1);
  limiter.rateLimited("busy", 2, 60_000, 2);
  limiter.rateLimited("new", 2, 60_000, 3);
  assert.equal(limiter.rateLimited("busy", 2, 60_000, 4), true);
});
