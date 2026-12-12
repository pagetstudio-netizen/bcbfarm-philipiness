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
      : { valid: false, message: "Enter the payment reference or confirmation message." };
  }

  return reference.trim()
    ? { valid: true }
    : { valid: false, message: "Enter the transaction reference or ID." };
}
