import test from "node:test";
import assert from "node:assert/strict";
import {
  isClaudePayDepositRecord,
  isClaudePayCallbackSourceAllowed,
  isClaudePayLiveRuntimeEnabled,
  isClaudePaySwitchEnabled,
  isValidClaudePayProductionBaseUrl,
  mapClaudePayStatus,
  matchesClaudePayTransaction,
  normalizeClaudePayProviderError,
  parseClaudePayCallbackIpAllowlist,
  signClaudePayFields,
  validateClaudePayRedirectUrl,
  verifyClaudePaySignature,
} from "./claudepay";

test("Claude Pay callbacks accept only configured source IPv4 addresses", () => {
  assert.deepEqual(parseClaudePayCallbackIpAllowlist("52.77.112.163"), ["52.77.112.163"]);
  assert.deepEqual(
    parseClaudePayCallbackIpAllowlist("52.77.112.163, 192.0.2.10"),
    ["52.77.112.163", "192.0.2.10"],
  );
  assert.equal(isClaudePayCallbackSourceAllowed("52.77.112.163", "52.77.112.163"), true);
  assert.equal(isClaudePayCallbackSourceAllowed("::ffff:52.77.112.163", "52.77.112.163"), true);
  assert.equal(isClaudePayCallbackSourceAllowed("192.0.2.10", "52.77.112.163"), false);
  assert.equal(isClaudePayCallbackSourceAllowed("52.77.112.163", ""), false);
  assert.equal(parseClaudePayCallbackIpAllowlist("52.77.112.163,broken"), undefined);
});

test("Claude Pay signatures sort fields, omit empty values, and exclude sign", () => {
  const fields = {
    order_id: "CP-101",
    merchant: "merchant-1",
    callback_url: "",
    amount: "300.00",
  };
  const signature = signClaudePayFields(fields, "secret");
  assert.equal(
    signature,
    signClaudePayFields({
      amount: "300.00",
      merchant: "merchant-1",
      order_id: "CP-101",
      sign: "ignored",
      callback_url: undefined,
    }, "secret"),
  );
  assert.equal(verifyClaudePaySignature({ ...fields, sign: signature }, "secret"), true);
  assert.equal(verifyClaudePaySignature({ ...fields, amount: "301.00", sign: signature }, "secret"), false);
});

test("Claude Pay status mapping only finalizes documented terminal states", () => {
  assert.equal(mapClaudePayStatus("5"), "approved");
  assert.equal(mapClaudePayStatus(3), "rejected");
  for (const status of [0, 1, 2, 6, 10, "unknown"]) {
    assert.equal(mapClaudePayStatus(status), "processing");
  }
});

test("Claude Pay channel availability accepts the active status labels shown by Admin", () => {
  for (const value of [1, "1", true, "true", "on", "yes", "active", "available", "enabled", "online", "success"]) {
    assert.equal(isClaudePaySwitchEnabled(value), true, `${String(value)} should be enabled`);
  }
  for (const value of [0, "0", false, "false", "off", "no", "inactive", "unavailable", "disabled", "offline", "failed", null, undefined, "unknown"]) {
    assert.equal(isClaudePaySwitchEnabled(value), false, `${String(value)} should be disabled`);
  }
});

test("Claude Pay provider errors are stored as bounded plain text", () => {
  assert.equal(normalizeClaudePayProviderError("  channel unavailable\nRetry later  "), "channel unavailable Retry later");
  assert.equal(normalizeClaudePayProviderError("<b>Rejected</b>"), "<b>Rejected</b>");
  assert.equal(normalizeClaudePayProviderError("x".repeat(600))?.length, 500);
  assert.equal(normalizeClaudePayProviderError(undefined), undefined);
});

test("Claude Pay deposits are identified before and after an order reference is saved", () => {
  assert.equal(isClaudePayDepositRecord({ paymentMethod: "Claude Pay GCash" }), true);
  assert.equal(isClaudePayDepositRecord({ claudePayOrderId: "CP-PAYIN-1", paymentMethod: "GCash" }), true);
  assert.equal(isClaudePayDepositRecord({ paymentMethod: "Manual GCash" }), false);
});

test("Claude Pay live calls are allowed only in production or Replit development", () => {
  assert.equal(isClaudePayLiveRuntimeEnabled({ NODE_ENV: "development", REPL_ID: "replit-test" }), true);
  assert.equal(isClaudePayLiveRuntimeEnabled({ NODE_ENV: "development" }), false);
  assert.equal(isClaudePayLiveRuntimeEnabled({ NODE_ENV: "test", REPL_ID: "replit-test" }), false);
  assert.equal(isClaudePayLiveRuntimeEnabled({ NODE_ENV: "production" }), true);
});

test("Claude Pay transaction validation binds merchant reference and PHP amount", () => {
  const expected = { merchantId: "merchant-1", orderId: "CP-101", amount: 300 };
  assert.equal(matchesClaudePayTransaction({
    merchant: "merchant-1",
    order_id: "CP-101",
    amount: "300.00",
  }, expected), true);
  assert.equal(matchesClaudePayTransaction({ merchant: "merchant-1", order_id: "other", amount: "300" }, expected), false);
  assert.equal(matchesClaudePayTransaction({ merchant: "merchant-1", order_id: "CP-101", amount: "301" }, expected), false);
  assert.equal(matchesClaudePayTransaction({ merchant: "other", order_id: "CP-101", amount: "300" }, expected), false);
});

test("Claude Pay accepts production HTTPS domains and redirect URLs only", () => {
  assert.equal(isValidClaudePayProductionBaseUrl("https://api.example.com"), true);
  assert.equal(isValidClaudePayProductionBaseUrl("http://api.example.com"), false);
  assert.equal(isValidClaudePayProductionBaseUrl("https://api.example.com/sandbox"), false);
  assert.equal(validateClaudePayRedirectUrl("https://checkout.example.com/order/1"), "https://checkout.example.com/order/1");
  assert.equal(validateClaudePayRedirectUrl("http://checkout.example.com/order/1"), undefined);
  assert.equal(validateClaudePayRedirectUrl("javascript:alert(1)"), undefined);
});
