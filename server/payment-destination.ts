export function normalizePaymentDestination(value: unknown): string {
  if (typeof value !== "string") {
    throw new Error("Numéro du destinataire invalide");
  }

  const normalized = value.trim().replace(/[\s().-]/g, "");
  if (!/^\+?[0-9]{3,20}$/.test(normalized)) {
    throw new Error("Saisissez un numéro du destinataire valide");
  }
  return normalized;
}
