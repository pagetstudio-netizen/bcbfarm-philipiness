import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeAuthAccountIdentifier,
  hashRateLimitKey,
} from "./auth-rate-limit";
import {
  sanitizeDepositForClient,
  sanitizeWithdrawalForClient,
} from "./payment-response-sanitizers";

test("account throttling uses a normalized account identity independent of IP", () => {
  const formatted = normalizeAuthAccountIdentifier("+229 01 23 45 67 89", "BJ");
  const local = normalizeAuthAccountIdentifier("0123456789", "BJ");

  assert.equal(formatted, local);
  assert.ok(formatted);
  assert.equal(
    hashRateLimitKey("test-secret", "login-account", formatted),
    hashRateLimitKey("test-secret", "login-account", local!),
  );
  assert.notEqual(
    hashRateLimitKey("test-secret", "login-ip", "192.0.2.1"),
    hashRateLimitKey("test-secret", "login-ip", "192.0.2.2"),
  );
  assert.equal(
    hashRateLimitKey("test-secret", "login-account", formatted!),
    hashRateLimitKey("test-secret", "login-account", formatted!),
  );
  assert.equal(normalizeAuthAccountIdentifier("invalid", "TG"), undefined);
});

test("deposit responses omit provider credentials", () => {
  const response = sanitizeDepositForClient({
    id: 42,
    status: "processing",
    sendavapayToken: "private-token",
    clapaySignature: "private-signature",
  });

  assert.deepEqual(response, { id: 42, status: "processing" });
  assert.equal("sendavapayToken" in response, false);
  assert.equal("clapaySignature" in response, false);
});

test("withdrawal responses omit provider signatures", () => {
  const response = sanitizeWithdrawalForClient({
    id: 19,
    status: "processing",
    clapaySignature: "private-signature",
  });

  assert.deepEqual(response, { id: 19, status: "processing" });
  assert.equal("clapaySignature" in response, false);
});
