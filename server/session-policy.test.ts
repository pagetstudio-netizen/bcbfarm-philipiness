import assert from "node:assert/strict";
import test from "node:test";
import {
  getSessionPolicy,
  SESSION_IDLE_TIMEOUT_MS,
  SESSION_IDLE_TIMEOUT_SECONDS,
} from "./session-policy";

test("active sessions renew together with the persistent-store expiry", () => {
  const policy = getSessionPolicy(true);

  assert.equal(policy.rolling, true);
  assert.equal(policy.cookie.maxAge, 30 * 24 * 60 * 60 * 1000);
  assert.equal(policy.storeTtlSeconds, policy.cookie.maxAge / 1000);
  assert.equal(policy.storeTtlSeconds, SESSION_IDLE_TIMEOUT_SECONDS);
  assert.equal(policy.cookie.maxAge, SESSION_IDLE_TIMEOUT_MS);
});

test("production session cookies remain secure and browser-only", () => {
  const production = getSessionPolicy(true);
  const development = getSessionPolicy(false);

  assert.equal(production.cookie.secure, true);
  assert.equal(production.cookie.httpOnly, true);
  assert.equal(production.cookie.sameSite, "none");
  assert.equal(development.cookie.secure, false);
  assert.equal(development.cookie.sameSite, "lax");
});
