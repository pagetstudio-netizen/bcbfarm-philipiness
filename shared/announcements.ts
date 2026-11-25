export const MAX_ANNOUNCEMENTS = 20;
export const MAX_ANNOUNCEMENT_TITLE_LENGTH = 140;
export const MAX_ANNOUNCEMENT_BODY_LENGTH = 8000;
export const MAX_ANNOUNCEMENT_IMAGE_LENGTH = 2_600_000;
export const MAX_ANNOUNCEMENTS_STORAGE_LENGTH = 12_000_000;

export interface AnnouncementDraft {
  title: string;
  body: string;
  image: string;
}

export interface AnnouncementPost extends AnnouncementDraft {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export type AnnouncementDraftValidation =
  | { valid: true; draft: AnnouncementDraft }
  | { valid: false; error: string };

const ANNOUNCEMENT_IMAGE_PATTERN =
  /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

export function validateAnnouncementDraft(value: unknown): AnnouncementDraftValidation {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { valid: false, error: "Le contenu de l’annonce est invalide." };
  }

  const input = value as Record<string, unknown>;
  if (typeof input.title !== "string" || typeof input.body !== "string") {
    return { valid: false, error: "Le titre et le texte de l’annonce sont requis." };
  }

  const title = input.title.trim();
  const body = input.body.trim();
  const image = typeof input.image === "string" ? input.image.trim() : "";

  if (!title) return { valid: false, error: "Saisissez le titre de l’annonce." };
  if (title.length > MAX_ANNOUNCEMENT_TITLE_LENGTH) {
    return { valid: false, error: `Le titre ne peut pas dépasser ${MAX_ANNOUNCEMENT_TITLE_LENGTH} caractères.` };
  }
  if (!body) return { valid: false, error: "Saisissez le texte de l’annonce." };
  if (body.length > MAX_ANNOUNCEMENT_BODY_LENGTH) {
    return { valid: false, error: `Le texte ne peut pas dépasser ${MAX_ANNOUNCEMENT_BODY_LENGTH} caractères.` };
  }
  if (image.length > MAX_ANNOUNCEMENT_IMAGE_LENGTH) {
    return { valid: false, error: "L’image est trop volumineuse." };
  }
  if (image && !ANNOUNCEMENT_IMAGE_PATTERN.test(image)) {
    return { valid: false, error: "L’image doit être au format PNG, JPEG ou WebP." };
  }

  return { valid: true, draft: { title, body, image } };
}

export function parseAnnouncementPosts(raw: string | null | undefined): AnnouncementPost[] {
  if (!raw) return [];
  if (raw.length > MAX_ANNOUNCEMENTS_STORAGE_LENGTH) {
    throw new Error("Les annonces enregistrées dépassent la taille autorisée.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Les annonces enregistrées sont illisibles.");
  }
  if (!Array.isArray(parsed) || parsed.length > MAX_ANNOUNCEMENTS) {
    throw new Error("La liste des annonces enregistrées est invalide.");
  }

  return parsed.map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new Error("Une annonce enregistrée est invalide.");
    }
    const value = item as Record<string, unknown>;
    const validated = validateAnnouncementDraft(value);
    if (!validated.valid || typeof value.id !== "string" || !/^[a-f0-9-]{36}$/i.test(value.id)) {
      throw new Error("Une annonce enregistrée est invalide.");
    }
    if (
      typeof value.createdAt !== "string" ||
      Number.isNaN(Date.parse(value.createdAt)) ||
      typeof value.updatedAt !== "string" ||
      Number.isNaN(Date.parse(value.updatedAt))
    ) {
      throw new Error("La date d’une annonce enregistrée est invalide.");
    }

    return {
      id: value.id,
      ...validated.draft,
      createdAt: new Date(value.createdAt).toISOString(),
      updatedAt: new Date(value.updatedAt).toISOString(),
    };
  });
}
