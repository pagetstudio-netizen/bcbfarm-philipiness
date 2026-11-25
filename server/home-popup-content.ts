import { DEFAULT_HOME_POPUP_IMAGE_PATH } from "@shared/home-popup-content";

export const MAX_HOME_POPUP_MESSAGE_LENGTH = 3000;
export const MAX_HOME_POPUP_IMAGE_DATA_LENGTH = 3_000_000;

export type HomePopupContentValidation =
  | { valid: true; message: string; image: string }
  | { valid: false; error: string };

export function validateHomePopupContent(
  rawMessage: unknown,
  rawImage: unknown,
): HomePopupContentValidation {
  if (typeof rawMessage !== "string" || rawMessage.length > MAX_HOME_POPUP_MESSAGE_LENGTH) {
    return { valid: false, error: "Le texte du popup ne peut pas dépasser 3 000 caractères." };
  }
  if (typeof rawImage !== "string" || rawImage.length > MAX_HOME_POPUP_IMAGE_DATA_LENGTH) {
    return { valid: false, error: "L’image du popup est trop volumineuse." };
  }
  if (
    rawImage &&
    rawImage !== DEFAULT_HOME_POPUP_IMAGE_PATH &&
    !/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(rawImage)
  ) {
    return { valid: false, error: "L’image doit être au format PNG, JPEG ou WebP." };
  }

  return { valid: true, message: rawMessage.trim(), image: rawImage };
}
