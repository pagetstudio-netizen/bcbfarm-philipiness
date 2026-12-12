import {
  MAX_WITHDRAWAL_PROOF_COMMENT_LENGTH,
  MAX_WITHDRAWAL_PROOF_IMAGE_LENGTH,
} from "@shared/withdrawal-proof";

export type WithdrawalProofValidation =
  | { valid: true; comment: string; screenshot: string }
  | { valid: false; message: string };

const IMAGE_DATA_URL_PATTERN =
  /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

export function validateWithdrawalProof(
  value: unknown,
): WithdrawalProofValidation {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { valid: false, message: "Les informations de la preuve sont invalides." };
  }

  const input = value as Record<string, unknown>;
  if (typeof input.comment !== "string" || typeof input.screenshot !== "string") {
    return { valid: false, message: "Add a comment and a screenshot of the received withdrawal." };
  }

  const comment = input.comment.trim();
  const screenshot = input.screenshot.trim();
  if (!comment) return { valid: false, message: "Saisissez un commentaire." };
  if (comment.length > MAX_WITHDRAWAL_PROOF_COMMENT_LENGTH) {
    return {
      valid: false,
      message: `The comment cannot exceed ${MAX_WITHDRAWAL_PROOF_COMMENT_LENGTH} characters.`,
    };
  }
  if (!screenshot) return { valid: false, message: "Add a screenshot of the received withdrawal." };
  if (screenshot.length > MAX_WITHDRAWAL_PROOF_IMAGE_LENGTH) {
    return { valid: false, message: "La capture est trop volumineuse." };
  }
  if (!IMAGE_DATA_URL_PATTERN.test(screenshot)) {
    return { valid: false, message: "The screenshot must be a valid PNG, JPEG, or WebP image." };
  }

  return { valid: true, comment, screenshot };
}
