import test from "node:test";
import assert from "node:assert/strict";
import {
  isValidClaudePayProductionBaseUrl,
  mapClaudePayStatus,
  matchesClaudePayTransaction,
  signClaudePayFields,
  validateClaudePayRedirectUrl,
  verifyClaudePaySignature,
} from "./claudepay";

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
