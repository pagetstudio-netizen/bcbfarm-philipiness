export type ManualDepositProofResult =
  | { valid: true }
  | { valid: false; message: string };

export function validateManualDepositProof(
  paymentSource: unknown,
  reference: string,
  paymentMessage: string,
): ManualDepositProofResult {
  if (paymentSource === "robotpay") {
    return reference || paymentMessage
      ? { valid: true }
      : { valid: false, message: "Saisissez la référence du paiement ou le message de confirmation reçu." };
  }

  return reference.trim()
    ? { valid: true }
    : { valid: false, message: "Saisissez la référence ou l’identifiant de la transaction." };
}
