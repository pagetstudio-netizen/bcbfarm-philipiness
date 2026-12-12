export const DEFAULT_WITHDRAWAL_TIME_ZONE = "Asia/Manila";

function parseHour(value: string | number | null | undefined, name: string): number {
  const text = value == null ? "" : String(value).trim();
  if (!/^\d+$/.test(text)) {
    throw new Error(`The ${name} withdrawal setting is invalid.`);
  }

  const hour = Number(text);
  if (!Number.isInteger(hour) || hour < 0 || hour > 24) {
    throw new Error(`The ${name} withdrawal setting is invalid.`);
  }
  return hour;
}

export const SUNDAY_WITHDRAWAL_BLOCK_MESSAGE =
  "Banks do not process withdrawals on Sundays. Please try again on Monday.";

export function isSundayInTimeZone(now: Date, timeZone: string | null | undefined): boolean {
  if (!Number.isFinite(now.getTime())) {
    throw new Error("The withdrawal request time is invalid.");
  }
  if (!timeZone?.trim()) {
    throw new Error("The withdrawal timezone is invalid.");
  }

  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
    }).format(now) === "Sun";
  } catch {
    throw new Error("The withdrawal timezone is invalid.");
  }
}

export function isWithinWithdrawalHours(
  now: Date,
  startHourValue: string | number | null | undefined,
  endHourValue: string | number | null | undefined,
  timeZone: string | null | undefined,
): boolean {
  const startHour = parseHour(startHourValue, "d’ouverture");
  const endHour = parseHour(endHourValue, "de fermeture");
  if (startHour >= 24 || endHour <= startHour || !timeZone?.trim()) {
    throw new Error("The withdrawal hours are invalid.");
  }
  if (!Number.isFinite(now.getTime())) {
    throw new Error("The withdrawal request time is invalid.");
  }

  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
  } catch {
    throw new Error("The withdrawal timezone is invalid.");
  }

  const hour = Number(parts.find((part) => part.type === "hour")?.value);
  const minute = Number(parts.find((part) => part.type === "minute")?.value);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) {
    throw new Error("Could not determine the local withdrawal time.");
  }

  const localMinutes = hour * 60 + minute;
  return localMinutes >= startHour * 60 && localMinutes < endHour * 60;
}
