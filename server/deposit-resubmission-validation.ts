import {
  MAX_DEPOSIT_RESUBMISSION_DESCRIPTION_LENGTH,
  MAX_DEPOSIT_RESUBMISSION_IMAGE_LENGTH,
} from "@shared/deposit-resubmission";

export type DepositResubmissionInput = {
  description: string;
  screenshot: string;
};

export type DepositResubmissionValidation =
  | { valid: true; data: DepositResubmissionInput }
  | { valid: false; message: string };

export function validateDepositResubmission(
  input: unknown,
): DepositResubmissionValidation {
  if (!input || typeof input !== "object") {
    return { valid: false, message: "Les informations du dépôt sont invalides." };
  }

  const value = input as Record<string, unknown>;
  if (typeof value.description !== "string") {
    return { valid: false, message: "La description du paiement est obligatoire." };
  }
  const description = value.description.trim();
  if (!description) {
    return { valid: false, message: "La description du paiement est obligatoire." };
  }
  if (description.length > MAX_DEPOSIT_RESUBMISSION_DESCRIPTION_LENGTH) {
    return { valid: false, message: "La description ne peut pas dépasser 350 caractères." };
  }

  if (typeof value.screenshot !== "string" || !value.screenshot) {
    return { valid: false, message: "La capture du paiement est obligatoire." };
  }
  if (value.screenshot.length > MAX_DEPOSIT_RESUBMISSION_IMAGE_LENGTH) {
    return { valid: false, message: "La capture dépasse la taille autorisée." };
  }
  if (!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value.screenshot)) {
    return { valid: false, message: "Choisissez une image PNG, JPEG ou WebP valide." };
  }

  return { valid: true, data: { description, screenshot: value.screenshot } };
}
