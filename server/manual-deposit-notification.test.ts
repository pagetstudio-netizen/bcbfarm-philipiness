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
    message: "Saisissez la référence ou l’identifiant de la transaction.",
  });
});

test("manual deposit alert includes review details and safely escapes user text", () => {
  const message = buildManualDepositNotification({
    depositId: 42,
    userId: 7,
    userName: "Awa <admin>",
    userPhone: "+22890000000",
    payerPhone: "+22891111111",
    amount: 5000,
    currency: "XOF",
    country: "Togo (TG)",
    operator: "TMoney",
    paymentType: "numéro",
    paymentDestination: "+22892222222",
    recipientName: "Compte TMoney Admin",
    paymentNumberId: 3,
    reference: "REF-<123>",
    paymentMessage: "Paiement reçu <OK>",
    createdAt: "2026-10-08T08:00:00.000Z",
  });

  assert.match(message, /Nouveau dépôt à vérifier/);
  assert.doesNotMatch(message, /RobotPay/);
  assert.match(message, /Dossier : <b>#42<\/b> — en attente/);
  assert.match(message, /Awa &lt;admin&gt;/);
  assert.match(message, /Montant : <b>5000 XOF<\/b>/);
  assert.match(message, /Destinataire : Compte TMoney Admin/);
  assert.match(message, /N° ou lien de paiement : <code>\+22892222222<\/code>/);
  assert.match(message, /Référence du paiement : <code>REF-&lt;123&gt;<\/code>/);
  assert.match(message, /Message du membre/);
  assert.match(message, /Paiement reçu &lt;OK&gt;/);
  assert.match(message, /Reçu le : 08\/10\/2026/);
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
    userName: "Awa Farms",
    userPhone: "+22890000000",
    payerName: "Awa Farms",
    amount: 5000,
    currency: "XOF",
    country: "Togo (TG)",
    paymentMethod: "TMoney",
    recipientName: "Compte marchand",
    paymentDestination: "TMoney - +22892222222",
    payerPhone: "+22891111111",
    reference: "REF-42",
    description: "J’ai payé depuis mon compte Mobile Money.",
    submittedAt: "2026-10-08T08:00:00.000Z",
  });

  assert.match(caption, /Dossier : #43/);
  assert.match(caption, /Dépôt initial : #42/);
  assert.match(caption, /Awa Farms/);
  assert.match(caption, /État précédent : refusé/);
  assert.match(caption, /5000 XOF/);
  assert.match(caption, /TMoney/);
  assert.match(caption, /Compte marchand/);
  assert.match(caption, /Numéro déclaré : \+22891111111/);
  assert.match(caption, /Capture de paiement jointe/);
  assert.match(caption, /J’ai payé depuis mon compte Mobile Money/);
  assert.match(caption, /Envoyé le : 08\/10\/2026/);
  assert.ok(caption.length <= 1024);
});
