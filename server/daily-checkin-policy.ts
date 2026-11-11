export function getDailyCheckinBonus(value: string | null | undefined): number {
  const normalized = value?.trim();
  if (!normalized || !/^\d+$/.test(normalized)) {
    throw new Error("Le bonus quotidien de connexion n’est pas configuré correctement.");
  }

  const amount = Number(normalized);
  if (!Number.isSafeInteger(amount)) {
    throw new Error("Le bonus quotidien de connexion n’est pas configuré correctement.");
  }
  return amount;
}

export function getLocalDayStart(now: Date = new Date()): Date {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return start;
}

export function isDailyCheckinAlreadyClaimedToday(
  lastClaim: Date | string | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!lastClaim) return false;

  const claimedAt = lastClaim instanceof Date ? lastClaim : new Date(lastClaim);
  return !Number.isNaN(claimedAt.getTime()) && claimedAt >= getLocalDayStart(now);
}
