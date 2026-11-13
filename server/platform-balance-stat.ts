export interface PlatformBalanceUserEntry {
  balance: string | number;
  signupBonusTotal: string | number;
  isEligibleForSignupBonusCount: boolean;
}

function toMinorUnits(value: string | number): number {
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0;
}

export function calculatePlatformBalanceTotal(entries: PlatformBalanceUserEntry[]): number {
  const totalMinorUnits = entries.reduce((total, entry) => {
    const balance = toMinorUnits(entry.balance);
    if (entry.isEligibleForSignupBonusCount) return total + balance;

    const signupBonus = Math.max(0, toMinorUnits(entry.signupBonusTotal));
    const remainingSignupBonus = Math.min(Math.max(0, balance), signupBonus);
    return total + balance - remainingSignupBonus;
  }, 0);

  return totalMinorUnits / 100;
}
