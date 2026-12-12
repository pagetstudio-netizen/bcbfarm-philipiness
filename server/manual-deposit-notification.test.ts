import assert from "node:assert/strict";
import test from "node:test";
import {
  buildDepositResubmissionNotification,
  buildManualDepositNotification,
} from "./telegram";
import { validateManualDepositProof } from "./manual-deposit-validation";

test("RobotPay accepts a reference or message without a screenshot", () => {
  assert.deepEqual(validateManualDepositProof("robotpay", "REF-1", ""), { valid: true });
  assert.deepEqual(validateManualDepositProof("robotpay", "", "Paiement reçu"), { valid: true });
  assert.equal(validateManualDepositProof("robotpay", "", "").valid, false);
});

test("manual payment-number deposits require a reference but no screenshot", () => {
  assert.deepEqual(validateManualDepositProof(undefined, "REF-1", ""), { valid: true });
  assert.deepEqual(validateManualDepositProof(undefined, "  REF-1  ", ""), { valid: true });
  assert.deepEqual(validateManualDepositProof(undefined, "", "Confirmation SMS"), {
    valid: false,
    message: "Enter the transaction reference or ID.",
  });
});

test("manual deposit alert includes review details and safely escapes user text", () => {
  const message = buildManualDepositNotification({
    depositId: 42,
    userId: 7,
    userName: "Mia <admin>",
    userPhone: "+639171234567",
    payerPhone: "+639181234567",
    amount: 5000,
    currency: "PHP",
    country: "Philippines (PH)",
    operator: "GCash",
    paymentType: "numéro",
    paymentDestination: "+639191234567",
    recipientName: "GCash business account",
    paymentNumberId: 3,
    reference: "REF-<123>",
    paymentMessage: "Payment received <OK>",
    createdAt: "2026-10-08T08:00:00.000Z",
  });

  assert.match(message, /New deposit awaiting review/);
  assert.doesNotMatch(message, /RobotPay/);
  assert.match(message, /Case: <b>#42<\/b> — pending/);
  assert.match(message, /Mia &lt;admin&gt;/);
  assert.match(message, /Amount: <b>PHP 5000<\/b>/);
  assert.match(message, /Recipient: GCash business account/);
  assert.match(message, /Payment number or link: <code>\+639191234567<\/code>/);
  assert.match(message, /Payment reference: <code>REF-&lt;123&gt;<\/code>/);
  assert.match(message, /Customer message/);
  assert.match(message, /Payment received &lt;OK&gt;/);
  assert.match(message, /Received: 10\/8\/26, 4:00 PM/);
  assert.doesNotMatch(message, /ID du moyen de paiement|Créé \(UTC\)|Utilisateur :.*ID/);
});

test("failed deposit resubmission alert contains the photo caption review details", () => {
  const caption = buildDepositResubmissionNotification({
    depositId: 43,
    originalDepositId: 42,
    orderNumber: "deqmsll-d-000043",
    originalOrderNumber: "deqmsll-d-000042",
    originalStatus: "rejected",
    userId: 7,
    userName: "Mia Farms",
    userPhone: "+639171234567",
    payerName: "Mia Farms",
    amount: 5000,
    currency: "PHP",
    country: "Philippines (PH)",
    paymentMethod: "GCash",
    recipientName: "Compte marchand",
    paymentDestination: "GCash - +639191234567",
    payerPhone: "+639181234567",
    reference: "REF-42",
    description: "I paid from my mobile wallet.",
    submittedAt: "2026-10-08T08:00:00.000Z",
  });

  assert.match(caption, /Case: #43/);
  assert.match(caption, /Original deposit: #42/);
  assert.match(caption, /Mia Farms/);
  assert.match(caption, /Previous status: rejected/);
  assert.match(caption, /Amount: PHP 5000/);
  assert.match(caption, /GCash/);
  assert.match(caption, /Recipient: Compte marchand/);
  assert.match(caption, /Payer number: \+639181234567/);
  assert.match(caption, /Payment screenshot attached/);
  assert.match(caption, /I paid from my mobile wallet/);
  assert.match(caption, /Submitted: 10\/8\/26, 4:00 PM/);
  assert.ok(caption.length <= 1024);
});
