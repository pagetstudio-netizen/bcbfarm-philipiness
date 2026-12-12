import assert from "node:assert/strict";
import test from "node:test";
import {
  getSecurityRateLimitKeys,
  normalizeAuthAccountIdentifier,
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
  const firstRequestKeys = getSecurityRateLimitKeys("test-secret", "login", "192.0.2.1", formatted);
  const secondRequestKeys = getSecurityRateLimitKeys("test-secret", "login", "192.0.2.2", local);
  assert.notEqual(firstRequestKeys[0], secondRequestKeys[0]);
  assert.equal(firstRequestKeys[1], secondRequestKeys[1]);
  assert.equal(normalizeAuthAccountIdentifier("invalid", "TG"), undefined);
});

test("deposit responses omit provider credentials", () => {
  const response = sanitizeDepositForClient({
    id: 42,
    status: "processing",
    sendavapayToken: "private-token",
    clapaySignature: "private-signature",
    claudePayOrderId: "CP-PAYIN-42",
    claudePayStatusCheckCount: 3,
  });

  assert.deepEqual(response, { id: 42, status: "processing", claudePayOrderId: "CP-PAYIN-42" });
  assert.equal("sendavapayToken" in response, false);
  assert.equal("clapaySignature" in response, false);
  assert.equal("claudePayStatusCheckCount" in response, false);
});

test("deposit review responses retain the payer reference and confirmation message", () => {
  const response = sanitizeDepositForClient({
    id: 43,
    reference: "TX-12345",
    paymentMessage: "Paiement envoyé avec succès",
    sendavapayToken: "private-token",
  });

  assert.equal(response.reference, "TX-12345");
  assert.equal(response.paymentMessage, "Paiement envoyé avec succès");
  assert.equal("sendavapayToken" in response, false);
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
