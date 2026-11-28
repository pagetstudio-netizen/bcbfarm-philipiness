import assert from "node:assert/strict";
import test from "node:test";
import { AuthSubmissionRateLimiter } from "./auth-submission-rate-limit";

test("registration submissions remain rate-limited without a visual challenge", () => {
  let now = 1_000;
  const limiter = new AuthSubmissionRateLimiter({ now: () => now });

  for (let attempt = 0; attempt < 10; attempt += 1) {
    assert.equal(limiter.recordRegistrationSubmission("ip-register").allowed, true);
  }
  assert.equal(limiter.recordRegistrationSubmission("ip-register").allowed, false);

  now += 10 * 60 * 1000;
  assert.equal(limiter.recordRegistrationSubmission("ip-register").allowed, true);
});

test("login submissions remain rate-limited without a visual challenge", () => {
  let now = 1_000;
  const limiter = new AuthSubmissionRateLimiter({ now: () => now });

  for (let attempt = 0; attempt < 10; attempt += 1) {
    assert.equal(limiter.recordLoginSubmission("ip-login").allowed, true);
  }
  assert.equal(limiter.recordLoginSubmission("ip-login").allowed, false);

  now += 10 * 60 * 1000;
  assert.equal(limiter.recordLoginSubmission("ip-login").allowed, true);
});
