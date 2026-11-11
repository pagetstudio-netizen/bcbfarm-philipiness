export const DEPOSIT_BONUS_DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export type DepositBonusDay = typeof DEPOSIT_BONUS_DAYS[number];

const COUNTRY_TIME_ZONES: Record<string, string> = {
  BF: "Africa/Ouagadougou",
  BJ: "Africa/Porto-Novo",
  CD: "Africa/Kinshasa",
  CG: "Africa/Brazzaville",
  CI: "Africa/Abidjan",
  CM: "Africa/Douala",
  NE: "Africa/Niamey",
  TG: "Africa/Lome",
};

export function getDepositWeekday(date: Date, countryCode: string): DepositBonusDay | null {
  if (Number.isNaN(date.getTime())) return null;
  const timeZone = COUNTRY_TIME_ZONES[countryCode.trim().toUpperCase()] || "Etc/UTC";
  const weekday = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone,
  }).format(date).toLowerCase();

  return DEPOSIT_BONUS_DAYS.includes(weekday as DepositBonusDay)
    ? weekday as DepositBonusDay
    : null;
}

export function isDepositBonusEligible(
  date: Date,
  countryCode: string,
  selectedDay: string,
): boolean {
  return DEPOSIT_BONUS_DAYS.includes(selectedDay as DepositBonusDay)
    && getDepositWeekday(date, countryCode) === selectedDay;
}

export function calculateDepositBonusAmount(amount: number, percentage: number): number {
  if (
    !Number.isFinite(amount)
    || amount <= 0
    || !Number.isFinite(percentage)
    || percentage <= 0
    || percentage > 100
  ) {
    return 0;
  }
  return Math.round((amount * percentage / 100 + Number.EPSILON) * 100) / 100;
}
