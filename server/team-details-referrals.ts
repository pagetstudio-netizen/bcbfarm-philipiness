export interface ReferralParentRow {
  referredBy: string | null;
}

export function buildDirectReferralCounts(
  referralCodes: string[],
  rows: ReferralParentRow[],
): Map<string, number> {
  const counts = new Map(referralCodes.map((code) => [code, 0]));
  for (const row of rows) {
    if (row.referredBy && counts.has(row.referredBy)) {
      counts.set(row.referredBy, counts.get(row.referredBy)! + 1);
    }
  }
  return counts;
}
