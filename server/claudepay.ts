import { createHash, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";

export type ClaudePayFields = Record<string, string | number | boolean | null | undefined>;
export type ClaudePayResponse = Record<string, unknown>;

export function isClaudePayDepositRecord(value: {
  claudePayOrderId?: string | null;
  paymentMethod?: string | null;
}): boolean {
  return Boolean(value.claudePayOrderId?.trim()) ||
    /^claude\s+pay\b/i.test(String(value.paymentMethod || "").trim());
}

export class ClaudePayRequestError extends Error {
  constructor(message: string, readonly definitiveRejection = false) {
    super(message);
    this.name = "ClaudePayRequestError";
  }
}

function normalizedProductionBaseUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new ClaudePayRequestError("Claude Pay production API URL is invalid.");
  }
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !["", "/"].includes(url.pathname)
  ) {
    throw new ClaudePayRequestError("Claude Pay requires a production HTTPS domain URL.");
  }
  return url;
}

export function isValidClaudePayProductionBaseUrl(raw: string): boolean {
  try {
    normalizedProductionBaseUrl(raw);
    return true;
  } catch {
    return false;
  }
}

export function isClaudePayLiveRuntimeEnabled(
  environment: NodeJS.ProcessEnv = process.env,
): boolean {
  if (environment.NODE_ENV === "production") return true;
  return environment.NODE_ENV === "development" &&
    Boolean(environment.REPL_ID);
}

export function getClaudePayConfig() {
  const apiBaseUrl = process.env.CLAUDE_PAY_API_BASE_URL?.trim() || "";
  const merchantId = process.env.CLAUDE_PAY_MERCHANT_ID?.trim() || "";
  const secretKey = process.env.CLAUDE_PAY_SECRET_KEY?.trim() || "";
  const baseUrl = normalizedProductionBaseUrl(apiBaseUrl);
  if (!merchantId || !secretKey) {
    throw new ClaudePayRequestError("Claude Pay production credentials are not configured.");
  }
  return { baseUrl, merchantId, secretKey };
}

export function isClaudePayConfigured(): boolean {
  try {
    getClaudePayConfig();
    return true;
  } catch {
    return false;
  }
}

function normalizeClaudePayIpv4(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  let address = value.trim().toLowerCase();
  if (address.startsWith("::ffff:")) address = address.slice("::ffff:".length);
  return isIP(address) === 4 ? address : undefined;
}

export function parseClaudePayCallbackIpAllowlist(value: unknown): string[] | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const entries = value.split(",").map((entry) => entry.trim());
  if (entries.some((entry) => !entry)) return undefined;
  const addresses = entries.map(normalizeClaudePayIpv4);
  if (addresses.some((address) => !address)) return undefined;
  return (addresses as string[]).filter((address, index, all) => all.indexOf(address) === index);
}

export function isClaudePayCallbackSourceAllowed(
  sourceIp: unknown,
  configuredAllowlist: unknown,
): boolean {
  const source = normalizeClaudePayIpv4(sourceIp);
  const allowlist = parseClaudePayCallbackIpAllowlist(configuredAllowlist);
  return Boolean(source && allowlist?.includes(source));
}

export function signClaudePayFields(fields: ClaudePayFields, secretKey: string): string {
  const canonical = Object.entries(fields)
    .filter(([name, value]) => name !== "sign" && value !== undefined && value !== null && String(value) !== "")
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([name, value]) => `${name}=${String(value)}`)
    .join("&");
  // Galaxy's documented protocol requires MD5; keep this only for provider interoperability.
  return createHash("md5").update(`${canonical}&key=${secretKey}`, "utf8").digest("hex");
}

export function verifyClaudePaySignature(fields: Record<string, unknown>, secretKey: string): boolean {
  const provided = String(fields.sign ?? "").trim().toLowerCase();
  if (!/^[a-f0-9]{32}$/.test(provided)) return false;
  const expected = signClaudePayFields(fields as ClaudePayFields, secretKey);
  const providedBytes = Buffer.from(provided, "hex");
  const expectedBytes = Buffer.from(expected, "hex");
  return providedBytes.length === expectedBytes.length && timingSafeEqual(providedBytes, expectedBytes);
}

export function mapClaudePayStatus(value: unknown): "approved" | "rejected" | "processing" {
  const status = Number(value);
  if (status === 5) return "approved";
  if (status === 3) return "rejected";
  return "processing";
}

export function isClaudePaySwitchEnabled(value: unknown): boolean {
  return [
    "1",
    "true",
    "on",
    "yes",
    "active",
    "available",
    "enabled",
    "online",
    "success",
  ].includes(String(value ?? "").trim().toLowerCase());
}

export function normalizeClaudePayProviderError(value: unknown): string | undefined {
  if (typeof value !== "string" && typeof value !== "number") return undefined;
  const message = String(value)
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 500);
  return message || undefined;
}

export function validateClaudePayRedirectUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

function toMinorUnits(value: unknown): number | undefined {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return undefined;
  return Math.round(amount * 100);
}

export function matchesClaudePayTransaction(
  response: ClaudePayResponse,
  expected: { merchantId: string; orderId: string; amount: number },
): boolean {
  const responseOrder = String(response.order_id ?? "").trim();
  const responseMerchant = String(response.merchant ?? "").trim();
  return responseOrder === expected.orderId &&
    (!responseMerchant || responseMerchant === expected.merchantId) &&
    toMinorUnits(response.amount) === toMinorUnits(expected.amount);
}

export async function claudePayPost(endpoint: string, fields: ClaudePayFields): Promise<ClaudePayResponse> {
  const { baseUrl, merchantId, secretKey } = getClaudePayConfig();
  const payload = {
    ...fields,
    merchant: merchantId,
  };
  const signedPayload = { ...payload, sign: signClaudePayFields(payload, secretKey) };
  const body = new URLSearchParams();
  for (const [name, value] of Object.entries(signedPayload)) {
    if (value !== undefined && value !== null) body.set(name, String(value));
  }

  let response: Response;
  try {
    response = await fetch(new URL(`/api/${endpoint.replace(/^\/+/, "")}`, baseUrl), {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
      body,
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new ClaudePayRequestError("Claude Pay did not respond. The transaction may still be processing.");
  }

  let result: ClaudePayResponse;
  try {
    result = await response.json() as ClaudePayResponse;
  } catch {
    throw new ClaudePayRequestError("Claude Pay returned an unreadable response.");
  }
  if (!response.ok) {
    const providerMessage = normalizeClaudePayProviderError(result.message);
    throw new ClaudePayRequestError(
      providerMessage || `Claude Pay returned HTTP ${response.status}.`,
      response.status >= 400 && response.status < 500,
    );
  }
  return result;
}

export async function claudePaySiteSwitch(): Promise<ClaudePayResponse> {
  return claudePayPost("site_switch_status", {});
}

export async function claudePayQuery(orderId: string): Promise<ClaudePayResponse> {
  return claudePayPost("query", { order_id: orderId });
}

export async function claudePayMerchantInfo(): Promise<ClaudePayResponse> {
  const response = await claudePayPost("me", {});
  const { merchantId, secretKey } = getClaudePayConfig();
  if (
    String(response.merchant ?? "") !== merchantId ||
    !verifyClaudePaySignature(response, secretKey)
  ) {
    throw new ClaudePayRequestError("Claude Pay merchant response signature is invalid.");
  }
  return response;
}
