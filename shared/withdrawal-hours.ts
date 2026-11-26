export const DEFAULT_WITHDRAWAL_TIME_ZONE = "Africa/Ndjamena";

function parseHour(value: string | number | null | undefined, name: string): number {
  const text = value == null ? "" : String(value).trim();
  if (!/^\d+$/.test(text)) {
    throw new Error(`Le réglage ${name} des retraits est invalide.`);
  }

  const hour = Number(text);
  if (!Number.isInteger(hour) || hour < 0 || hour > 24) {
    throw new Error(`Le réglage ${name} des retraits est invalide.`);
  }
  return hour;
}

export const SUNDAY_WITHDRAWAL_BLOCK_MESSAGE =
  "Les banques ne traitent pas les retraits le dimanche. Veuillez réessayer lundi.";

export function isSundayInTimeZone(now: Date, timeZone: string | null | undefined): boolean {
  if (!Number.isFinite(now.getTime())) {
    throw new Error("L’heure de la demande de retrait est invalide.");
  }
  if (!timeZone?.trim()) {
    throw new Error("Le fuseau horaire des retraits est invalide.");
  }

  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
    }).format(now) === "Sun";
  } catch {
    throw new Error("Le fuseau horaire des retraits est invalide.");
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
    throw new Error("La plage horaire des retraits est invalide.");
  }
  if (!Number.isFinite(now.getTime())) {
    throw new Error("L’heure de la demande de retrait est invalide.");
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
    throw new Error("Le fuseau horaire des retraits est invalide.");
  }

  const hour = Number(parts.find((part) => part.type === "hour")?.value);
  const minute = Number(parts.find((part) => part.type === "minute")?.value);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) {
    throw new Error("Impossible de déterminer l’heure locale des retraits.");
  }

  const localMinutes = hour * 60 + minute;
  return localMinutes >= startHour * 60 && localMinutes < endHour * 60;
}
