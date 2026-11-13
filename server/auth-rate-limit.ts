import { createHmac } from "node:crypto";
import { normalizeBeninPhone } from "@shared/phone";

export function normalizeAuthAccountIdentifier(phone: unknown, country: unknown): string | undefined {
  if (typeof phone !== "string") return undefined;
  const countryCode = typeof country === "string" ? country.trim().toUpperCase() : "";
  const normalizedPhone = countryCode === "BJ"
    ? normalizeBeninPhone(phone) || phone
    : phone;
  const digits = normalizedPhone.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 20 ? digits : undefined;
}

export function hashRateLimitKey(secret: string, scope: string, identity: string): string {
  return createHmac("sha256", secret)
    .update(`${scope}:${identity}`, "utf8")
    .digest("hex");
}

export function getSecurityRateLimitKeys(
  secret: string,
  action: string,
  clientKey: string,
  accountIdentifier?: string,
): string[] {
  const keys = [hashRateLimitKey(secret, `${action}:ip`, clientKey)];
  if (accountIdentifier) {
    keys.push(hashRateLimitKey(secret, `${action}:account`, accountIdentifier));
  }
  return keys;
}
