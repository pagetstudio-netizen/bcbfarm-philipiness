export const WEEKLY_TEAM_BONUS_DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export type WeeklyTeamBonusDay = (typeof WEEKLY_TEAM_BONUS_DAYS)[number];

export const WEEKLY_TEAM_BONUS_TIME_ZONE = "Africa/Ndjamena";

export function isWeeklyTeamBonusDay(value: unknown): value is WeeklyTeamBonusDay {
  return typeof value === "string" && WEEKLY_TEAM_BONUS_DAYS.includes(value as WeeklyTeamBonusDay);
}

export function getWeeklyTeamBonusWeekday(date: Date): WeeklyTeamBonusDay | null {
  if (!Number.isFinite(date.getTime())) return null;
  const weekday = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: WEEKLY_TEAM_BONUS_TIME_ZONE,
  }).format(date).toLowerCase();
  return isWeeklyTeamBonusDay(weekday) ? weekday : null;
}
