import assert from "node:assert/strict";
import test from "node:test";
import {
  buildClaudePayDepositSupportCopy,
  buildClaudePayWithdrawalSupportCopy,
} from "./claudepay-support";

const base = {
  merchantId: "merchant-demo",
  apiBaseUrl: "https://cloud.ygpapi.com",
  appBaseUrl: "https://bcbfarm.tapfort.com",
};

test("Claude Pay deposit support copy reflects the actual payin fields without a signature", () => {
  const copy = buildClaudePayDepositSupportCopy(base, {
    id: 72,
    orderId: "CP-PAYIN-72",
    amount: 500,
    country: "PH",
    paymentMethod: "Claude Pay GCash",
    status: "processing",
    createdAt: new Date("2026-12-13T09:00:00.000Z"),
  });

  assert.equal(copy.request.endpoint, "https://cloud.ygpapi.com/api/transfer");
  assert.deepEqual(copy.request.fields, {
    merchant: "merchant-demo",
    payment_type: "7",
    amount: "500.00",
    order_id: "CP-PAYIN-72",
    bank_code: "mya",
    callback_url: "https://bcbfarm.tapfort.com/api/webhooks/claudepay",
    return_url: "https://bcbfarm.tapfort.com/robotpay?amount=500&country=PH&depositId=72&claudepay_return=1",
  });
  assert.equal(copy.transaction.status, "processing");
  assert.equal(copy.signature_included, false);
  assert.equal("sign" in copy.request.fields, false);
  assert.equal(JSON.stringify(copy).includes("merchant-demo"), true);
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
  assert.deepEqual(copy.request.fields, {
    merchant: "merchant-demo",
    total_amount: "450.00",
    callback_url: "https://bcbfarm.tapfort.com/api/webhooks/claudepay",
    order_id: "CP-PAYOUT-24",
    bank: "PMP",
    bank_card_name: "Account Holder",
    bank_card_account: "09171234567",
    bank_card_remark: "no",
  });
  assert.equal(copy.signature_included, false);
  assert.equal("sign" in copy.request.fields, false);
  assert.equal("secretKey" in copy.request.fields, false);
  assert.equal(copy.request.fields.bank_card_account, "09171234567");
});
