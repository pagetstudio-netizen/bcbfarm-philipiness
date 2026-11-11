export function resolvePaymentUssdCode(
  template: string | null | undefined,
  amount: number,
): string {
  const value = template?.trim() || "";
  if (!value) return "";
  if (!Number.isFinite(amount) || amount <= 0) return "";

  const formattedAmount = String(Math.round(amount));
  return value.replace(/\{(?:montant|amount)\}/gi, formattedAmount);
}
