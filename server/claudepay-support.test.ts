import assert from "node:assert/strict";
import test from "node:test";
import {
  buildClaudePayDepositSupportCopy,
  buildClaudePayWithdrawalSupportCopy,
} from "./claudepay-support";
import { signClaudePayFields } from "./claudepay";

const base = {
  merchantId: "merchant-demo",
  secretKey: "test-only-secret",
  apiBaseUrl: "https://cloud.ygpapi.com",
  appBaseUrl: "https://bcbfarm.tapfort.com",
};

test("Claude Pay deposit support copy reflects the actual payin fields and signature", () => {
  const copy = buildClaudePayDepositSupportCopy(base, {
    id: 72,
    orderId: "CP-PAYIN-72",
    amount: 500,
    country: "PH",
    paymentMethod: "Claude Pay GCash",
    status: "processing",
    createdAt: new Date("2026-12-13T09:00:00.000Z"),
    providerError: "GCash currently unavailable",
  });

  assert.equal(copy.request.endpoint, "https://cloud.ygpapi.com/api/transfer");
  const { sign, ...payinFields } = copy.request.fields;
  assert.deepEqual(payinFields, {
    merchant: "merchant-demo",
    payment_type: "7",
    amount: "500.00",
    order_id: "CP-PAYIN-72",
    bank_code: "mya",
    callback_url: "https://bcbfarm.tapfort.com/api/webhooks/claudepay",
    return_url: "https://bcbfarm.tapfort.com/robotpay?amount=500&country=PH&depositId=72&claudepay_return=1",
  });
  assert.equal(copy.transaction.status, "processing");
  assert.equal(copy.transaction.provider_error_message, "GCash currently unavailable");
  assert.equal(copy.signature_included, true);
  assert.equal(sign, signClaudePayFields(payinFields, base.secretKey));
  assert.equal(JSON.stringify(copy).includes("merchant-demo"), true);
  assert.equal(JSON.stringify(copy).includes(base.secretKey), false);
});

test("Claude Pay PayMaya deposit support copy uses its production transfer codes", () => {
  const copy = buildClaudePayDepositSupportCopy(base, {
    id: 73,
    orderId: "CP-PAYIN-73",
    amount: 500,
    country: "PH",
    paymentMethod: "Claude Pay PayMaya",
    status: "processing",
    createdAt: new Date("2026-12-13T09:00:00.000Z"),
  });

  assert.equal(copy.request.fields.payment_type, "3");
  assert.equal(copy.request.fields.bank_code, "PMP");
});

test("Claude Pay payout support copy reflects its daifu fields and omits credentials", () => {
  const copy = buildClaudePayWithdrawalSupportCopy(base, {
    id: 24,
    orderId: "CP-PAYOUT-24",
    netAmount: 450,
    paymentMethod: "PayMaya",
    accountName: "Account Holder",
    accountNumber: "09171234567",
    status: "processing",
    createdAt: new Date("2026-12-13T09:00:00.000Z"),
  }, "PMP");

  assert.equal(copy.request.endpoint, "https://cloud.ygpapi.com/api/daifu");
  const { sign, ...payoutFields } = copy.request.fields;
  assert.deepEqual(payoutFields, {
    merchant: "merchant-demo",
    total_amount: "450.00",
    callback_url: "https://bcbfarm.tapfort.com/api/webhooks/claudepay",
    order_id: "CP-PAYOUT-24",
    bank: "PMP",
    bank_card_name: "Account Holder",
    bank_card_account: "09171234567",
    bank_card_remark: "no",
  });
  assert.equal(copy.signature_included, true);
  assert.equal(sign, signClaudePayFields(payoutFields, base.secretKey));
  assert.equal("secretKey" in copy.request.fields, false);
  assert.equal(copy.request.fields.bank_card_account, "09171234567");
});
