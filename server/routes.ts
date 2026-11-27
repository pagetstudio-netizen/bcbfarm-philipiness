import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { randomInt, randomUUID } from "node:crypto";
import session from "express-session";
import { storage } from "./storage";
import { validateHomePopupContent } from "./home-popup-content";
import { validateWithdrawalProof } from "./withdrawal-proof-validation";
import {
  MAX_ANNOUNCEMENTS,
  MAX_ANNOUNCEMENTS_STORAGE_LENGTH,
  parseAnnouncementPosts,
  validateAnnouncementDraft,
} from "@shared/announcements";
import { databaseUrl, pool } from "./db";
import {
  canAccessBankerRoute,
  canNonSuperAdminAccessAdminRoute,
  hasAdminPinVerification,
} from "./admin-access";
import { registerSchema, loginSchema, depositSchema, walletSchema, phoneNumberSchema, type Deposit, type Product, type User, type Withdrawal } from "@shared/schema";
import { getTransactionOrderNumber } from "@shared/transaction-order-number";
import {
  changeUserPassword,
  isBcryptHash,
  resetUserPassword,
  verifyAdminPin,
  verifyPassword,
} from "./password-utils";
import {
  getSecurityRateLimitKeys,
  normalizeAuthAccountIdentifier,
} from "./auth-rate-limit";
import {
  sanitizeDepositForClient,
  sanitizeWithdrawalForClient,
} from "./payment-response-sanitizers";
import {
  normalizeBeninPhone,
  PPAYPROS_COUNTRY_CODES,
} from "@shared/phone";
import { DEFAULT_WITHDRAWAL_TIME_ZONE } from "@shared/withdrawal-hours";
import {
  FORTUNE_WHEEL_PRIZES,
  selectFortuneWheelOutcome,
} from "@shared/fortune-wheel";
import { z } from "zod";
import { isProductAvailableForCountry, isValidLaunchSchedule } from "./product-schedule";
import {
  getDailyCheckinBonus,
  isDailyCheckinAlreadyClaimedToday,
} from "./daily-checkin-policy";
import { DEPOSIT_BONUS_DAYS, type DepositBonusDay } from "./deposit-bonus";
import { WEEKLY_TEAM_BONUS_DAYS, type WeeklyTeamBonusDay } from "@shared/weekly-team-bonus";
import {
  hasReachedProductPurchaseLimit,
  hasPurchasedActivityLaunch,
} from "../shared/product-purchase-limit";
import {
  formatActivityProductName,
  getNextActivityProductNumber,
} from "../shared/activity-product-names";
import ConnectPgSimple from "connect-pg-simple";
import {
  createPayment as sendavapayCreate,
  initiatePayment as sendavapayInitiate,
  submitOtp as sendavapaySubmitOtp,
  retryPayment as sendavapayRetry,
  verifyPayment as sendavapayVerify,
  verifyWebhookSignature as sendavapayVerifySignature,
  mapSendavapayStatus,
  formatPhone as sendavapayFormatPhone,
  getCurrency as sendavapayGetCurrency,
  toSendavapayCountry,
} from "./sendavapay";
import {
  createPpayProsMerchantOrderNo,
  createPpayProsPayin,
  createPpayProsPayout,
  formatPpayProsBeninPhone,
  formatPpayProsPhone,
  isPpayProsPayinEnabledForCountry,
  isPpayProsPayoutEnabledForCountry,
  canAdminUpdatePpayProsCountryConfirmation,
  getPpayProsPayoutAccountCode,
  getPpayProsCredentials,
  parsePpayProsMerchantOrderNo,
  PpayProsApiError,
  queryPpayProsPayout,
  toPpayProsAmount,
  verifyPpayProsSignature,
} from "./ppaypros";
import {
  buildPaymentUrl as westpayBuildUrl,
  verifyWebhookSignature as westpayVerifySignature,
  transfer as westpayTransfer,
  formatMsisdn as westpayFormatMsisdn,
} from "./westpay";
import {
  createPayin as inpayCreatePayin,
  createPayout as inpayCreatePayout,
  createOutTradeNo as inpayCreateOutTradeNo,
  findVerifiedAccount as inpayFindVerifiedAccount,
  getBalance as inpayGetBalance,
  getInpayAccount,
  getInpayEnabledCountries,
  getCountryName as inpayGetCountryName,
  isInpayConfigured,
  isInpayCountryEnabled,
  mapPayinStatus as mapInpayPayinStatus,
  mapPayoutStatus as mapInpayPayoutStatus,
  resolveBankCode as inpayResolveBankCode,
} from "./inpay";
import {
  collectPayment as ashtechCollect,
  getCountries as ashtechGetCountries,
  getTransaction as ashtechGetTransaction,
  isAshtechConfigured,
  mapAshtechStatus,
  AshtechApiError,
  verifyAshtechWebhookSignature,
} from "./ashtechpay";
import { resolvePaymentWebhookBaseUrl } from "./payment-webhook-url";
import {
  clapayCheckStatus,
  clapayGetBalance,
  clapayGetCountryData,
  clapayGetOperators,
  clapayInitiatePayment,
  filterConfiguredClapayOperators,
  isClapayConfigured,
  isClapayCountry,
  isClapayWebhookConfigured,
  mapClapayStatus,
  normalizeClapayPhone,
  validateClapayPaymentUrl,
  verifyClapayWebhookSignature,
  getClapayWebhookSecrets,
  type ClapayMethod,
} from "./clapay";
import {
  createDrimPayReference,
  drimPayGetBalance,
  drimPayGetPayin,
  DRIMPAY_MAX_PAYIN_STATUS_CHECKS,
  drimPayGetPayout,
  createDrimPayDescription,
  drimPayInitiatePayin,
  drimPayInitiatePayout,
  drimPayOperatorsForCountry,
  getDrimPayWavePaymentUrl,
  getDrimPayOperatorSlug,
  getDrimPayWebhookSecret,
  isDrimPayConfigured,
  isDrimPayCountry,
  isDrimPayWebhookConfigured,
  mapDrimPayStatus,
  normalizeDrimPayPhone,
  unwrapDrimPayResponse,
  verifyDrimPayWebhookSignature,
  DrimPayApiError,
} from "./drimpay";
import {
  buildManualDepositNotification,
  buildDepositResubmissionNotification,
  formatTelegramValue,
  isTelegramConfigured,
  sendTelegramInpayError,
  sendTelegramMessage,
  sendTelegramPhoto,
  sendTelegramPaymentError,
  sendTelegramSecurityAlert,
} from "./telegram";
import { requestWithdrawal } from "./withdrawal-request";
import { validateDepositResubmission } from "./deposit-resubmission-validation";
import { invitationTaskUpdateSchema } from "./task-admin-validation";
import { validateManualDepositProof } from "./manual-deposit-validation";
import { normalizePaymentDestination } from "./payment-destination";
import { registrationCaptchaService } from "./registration-captcha";
import express from "express";

// --- Brute-force protection (in-memory) ---
const loginAttempts = new Map<string, { count: number; blockedUntil: number }>();
const MAX_LOGIN_ATTEMPTS = 5;
const BLOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const REGISTRATION_SUBMISSION_LIMIT = 10;
const REGISTRATION_SUBMISSION_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_SUBMISSION_LIMIT = 10;
const LOGIN_SUBMISSION_WINDOW_MS = 10 * 60 * 1000;

function getClientKey(req: Request): string {
  return req.ip || req.socket.remoteAddress || "unknown";
}

function getPublicBaseUrl(req: Request): string {
  const configuredUrl = process.env.PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (configuredUrl) return configuredUrl;

  const devDomain = process.env.REPLIT_DEV_DOMAIN?.trim();
  if (devDomain) return `https://${devDomain}`;

  const forwardedProto = String(req.headers["x-forwarded-proto"] || req.protocol)
    .split(",")[0]
    .trim();
  return `${forwardedProto}://${req.get("host")}`;
}

function getPaymentWebhookBaseUrl(req: Request): string {
  return resolvePaymentWebhookBaseUrl({
    configuredUrl:
      process.env.ASHTECHPAY_WEBHOOK_BASE_URL || process.env.PUBLIC_APP_URL,
    fallbackUrl: getPublicBaseUrl(req),
    requestHost: req.get("host"),
    forwardedProto: String(req.headers["x-forwarded-proto"] || ""),
    requestProtocol: req.protocol,
    origin: req.get("origin"),
  });
}

function ppayProsCallbackPayload(req: Request): Record<string, unknown> {
  const combined = {
    ...(req.query as Record<string, unknown>),
    ...((req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>),
  };
  return Object.fromEntries(
    Object.entries(combined)
      .filter(([, value]) => typeof value === "string" || typeof value === "number")
      .map(([key, value]) => [key, String(value)]),
  );
}

async function reconcilePpayProsPayout(
  withdrawal: Withdrawal,
  merchantOrderNo: string,
  stateValue: unknown,
  transferId?: string,
): Promise<Withdrawal | undefined> {
  if (withdrawal.omnipayReference !== merchantOrderNo) {
    throw new Error("Référence PPayPros différente de celle du retrait.");
  }
  if (withdrawal.status === "approved" || withdrawal.status === "rejected") return withdrawal;

  const state = Number(stateValue);
  if (state === 0 || state === 1) {
    return storage.updateWithdrawal(withdrawal.id, {
      status: "processing",
      ...(transferId ? { omnipayId: transferId } : {}),
    });
  }
  if (state !== 2 && state !== 3 && state !== 4) {
    throw new Error("État de virement PPayPros inconnu.");
  }

  const terminalStatus = state === 2 ? "approved" : "rejected";
  const finalized = await storage.claimWithdrawalFinalization(withdrawal.id, terminalStatus);
  if (!finalized) return await storage.getWithdrawal(withdrawal.id);

  let updated = finalized;
  if (transferId) {
    updated = await storage.updateWithdrawal(withdrawal.id, { omnipayId: transferId });
  }
  return updated;
}

const MAX_ADMIN_PIN_ATTEMPTS = 5;
const ADMIN_PIN_BLOCK_DURATION_MS = 15 * 60 * 1000;

function checkBruteForce(req: Request, res: Response): boolean {
  const key = getClientKey(req);
  const now = Date.now();
  const record = loginAttempts.get(key);
  if (record && record.blockedUntil > now) {
    const minutesLeft = Math.ceil((record.blockedUntil - now) / 60000);
    res.status(429).json({ message: `Trop de tentatives. Réessayez dans ${minutesLeft} minute(s).` });
    return true;
  }
  return false;
}

function recordFailedAttempt(req: Request) {
  const key = getClientKey(req);
  const now = Date.now();
  const record = loginAttempts.get(key) || { count: 0, blockedUntil: 0 };
  record.count += 1;
  if (record.count >= MAX_LOGIN_ATTEMPTS) {
    record.blockedUntil = now + BLOCK_DURATION_MS;
    record.count = 0;
    void sendTelegramSecurityAlert(
      key,
      "Trop de tentatives. Réessayez dans 15 minute(s).",
    ).catch((error) => console.error("[telegram] security notification failed:", error.message));
  }
  loginAttempts.set(key, record);
}

function clearFailedAttempts(req: Request) {
  loginAttempts.delete(getClientKey(req));
}

function getBlockedIps(value: string | undefined): string[] {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

const BLOCKED_IP_CACHE_TTL_MS = 15_000;
let blockedIpsCache: { values: string[]; expiresAt: number } | null = null;

async function getCachedBlockedIps(): Promise<string[]> {
  const now = Date.now();
  if (blockedIpsCache && blockedIpsCache.expiresAt > now) {
    return blockedIpsCache.values;
  }

  const values = getBlockedIps((await storage.getSetting("blockedIps")) ?? undefined);
  blockedIpsCache = { values, expiresAt: now + BLOCKED_IP_CACHE_TTL_MS };
  return values;
}

function updateBlockedIpsCache(values: string[]) {
  blockedIpsCache = {
    values,
    expiresAt: Date.now() + BLOCKED_IP_CACHE_TTL_MS,
  };
}
// --- end brute-force protection ---

function parseDrimPayOperators(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((operator): operator is string => typeof operator === "string");
  }
  if (typeof value !== "string" || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed
        .map((operator) =>
          typeof operator === "string"
            ? operator
            : operator?.name || operator?.operator || operator?.code || "",
        )
        .filter((operator): operator is string => typeof operator === "string" && Boolean(operator.trim()));
    }
  } catch {
    // Older country records may contain comma-separated operator names.
  }
  return value.split(",").map((operator) => operator.trim()).filter(Boolean);
}

function isDrimPayCountryEnabled(
  settings: Record<string, string>,
  kind: "Payin" | "Payout",
  country: string,
) {
  const normalizedCountry = country.trim().toUpperCase();
  const enabled = settings[`drimpay${kind}Enabled`] === "true";
  const countries = (settings[`drimpay${kind}Countries`] || "")
    .split(",")
    .map((code) => code.trim().toUpperCase())
    .filter(Boolean);
  return enabled && countries.includes(normalizedCountry) && isDrimPayCountry(normalizedCountry);
}

function isClapayCountryEnabled(
  settings: Record<string, string>,
  kind: "Payin" | "Payout",
  country: string,
) {
  const normalizedCountry = country.trim().toUpperCase();
  const enabled = settings[`clapay${kind}Enabled`] === "true";
  const countries = (settings[`clapay${kind}Countries`] || "")
    .split(",")
    .map((code) => code.trim().toUpperCase())
    .filter(Boolean);
  return enabled && countries.includes(normalizedCountry) && isClapayCountry(normalizedCountry);
}

function getRouteParam(value: string | string[]): string {
  return Array.isArray(value) ? value[0] ?? "" : value;
}

async function creditApprovedDeposit(
  depositId: number,
  descriptionLabel = "Dépôt RobotPay",
  processedBy?: number,
  allowRejected = false,
) {
  const settings = await storage.getSettings();
  const result = await storage.approveAndCreditDeposit(depositId, {
    bonusEnabled: settings.depositBonusEnabled === "true",
    bonusDay: settings.depositBonusDay || "monday",
    bonusPercent: Number(settings.depositBonusPercent || "0"),
    descriptionLabel,
    processedBy,
    allowRejected,
  });
  if (!result) return undefined;

  const deposit = result.deposit;
  const user = await storage.getUser(deposit.userId);
  if (!user) return deposit;
  await storage.processDepositReferralCommissions(user.id, deposit.amount);
  void sendTelegramMessage(
    [
      "✅ <b>Dépôt validé</b>",
      `Utilisateur : ${formatTelegramValue(user.fullName)}`,
      `Montant : <b>${formatTelegramValue(deposit.amount)} XOF</b>`,
      `Référence : ${formatTelegramValue(deposit.id)}`,
      `Pays : ${formatTelegramValue(user.country)}`,
    ].join("\n"),
  ).catch((error) => console.error("[telegram] deposit notification failed:", error.message));
  return deposit;
}

function unwrapClapayResponse(response: Record<string, any>): Record<string, any> {
  const data = response.data;
  return data && typeof data === "object" && !Array.isArray(data)
    ? data as Record<string, any>
    : response;
}

async function validateClapayTransaction(
  record: Pick<Deposit, "amount" | "country" | "clapayTransactionId"> | Pick<Withdrawal, "netAmount" | "country" | "clapayTransactionId">,
  response: Record<string, any>,
  method: ClapayMethod,
): Promise<boolean> {
  const data = unwrapClapayResponse(response);
  const expectedAmount = method === "MERCHANT"
    ? (record as Pick<Deposit, "amount" | "country" | "clapayTransactionId">).amount
    : (record as Pick<Withdrawal, "netAmount" | "country" | "clapayTransactionId">).netAmount;
  const country = String(data.transaction_country_code || data.country_code || "").trim().toUpperCase();
  const transactionMethod = String(data.transaction_method || data.method || "").trim().toUpperCase();
  const configuredCountry = (await storage.getCountries()).find(
    (item) => item.code.trim().toUpperCase() === record.country.trim().toUpperCase(),
  );
  const providerCurrency = String(data.currency || data.transaction_currency || "").trim().toUpperCase();
  const currencyMatches = !providerCurrency ||
    providerCurrency === configuredCountry?.currency.trim().toUpperCase();
  return (
    String(data.transaction_id || "").trim() === record.clapayTransactionId &&
    Number(data.amount) === expectedAmount &&
    country === record.country.trim().toUpperCase() &&
    transactionMethod === method &&
    Boolean(configuredCountry?.currency) &&
    currencyMatches
  );
}

async function reconcileClapayDeposit(deposit: Deposit, response: Record<string, any>) {
  if (!deposit.clapayTransactionId || !(await validateClapayTransaction(deposit, response, "MERCHANT"))) {
    throw new Error("Les données vérifiées par Clapay ne correspondent pas à ce dépôt.");
  }
  const data = unwrapClapayResponse(response);
  const status = mapClapayStatus(data.status);
  if (status === "approved") {
    await creditApprovedDeposit(deposit.id, "Dépôt Mobile Money");
    await storage.clearClapayStatusCheckCount(deposit.id).catch(() => undefined);
    return await storage.getDeposit(deposit.id);
  }
  if (status === "rejected") {
    await storage.claimDepositRejection(deposit.id);
    await storage.clearClapayStatusCheckCount(deposit.id).catch(() => undefined);
    return await storage.getDeposit(deposit.id);
  }
  return storage.updateDeposit(deposit.id, {
    status: "processing",
    ...(data.signature ? { clapaySignature: String(data.signature) } : {}),
  });
}

const CLAPAY_MAX_USER_STATUS_CHECKS = 5;

async function reconcileClapayWithdrawal(withdrawal: Withdrawal, response: Record<string, any>) {
  if (!withdrawal.clapayTransactionId || !(await validateClapayTransaction(withdrawal, response, "CASHIN"))) {
    throw new Error("Les données vérifiées par Clapay ne correspondent pas à ce retrait.");
  }
  const data = unwrapClapayResponse(response);
  const status = mapClapayStatus(data.status);
  if (status === "pending") {
    return storage.updateWithdrawal(withdrawal.id, {
      status: "processing",
      ...(data.signature ? { clapaySignature: String(data.signature) } : {}),
    });
  }
  const finalized = await storage.claimWithdrawalFinalization(withdrawal.id, status);
  if (!finalized) return storage.getWithdrawal(withdrawal.id);
  const updated = await storage.updateWithdrawal(withdrawal.id, {
    clapaySignature: String(data.signature || withdrawal.clapaySignature || ""),
  });
  return updated;
}

async function reconcileDrimPayDeposit(
  deposit: Awaited<ReturnType<typeof storage.getDeposit>> & {},
  response: Record<string, any>,
) {
  const data = unwrapDrimPayResponse(response);
  if (data.amount !== undefined && Number(data.amount) !== deposit.amount) {
    throw new Error("Le montant confirmé par DrimPay ne correspond pas au dépôt.");
  }
  if (data.country_code && String(data.country_code).toUpperCase() !== deposit.country.toUpperCase()) {
    throw new Error("Le pays confirmé par DrimPay ne correspond pas au dépôt.");
  }
  if (data.order_id && deposit.drimpayOrderId && String(data.order_id) !== deposit.drimpayOrderId) {
    throw new Error("La référence de commande DrimPay ne correspond pas au dépôt.");
  }
  if (data.reference && deposit.drimpayReference && String(data.reference) !== deposit.drimpayReference) {
    throw new Error("La référence DrimPay ne correspond pas au dépôt.");
  }

  const status = mapDrimPayStatus(data.status);
  if (status === "approved") {
    await creditApprovedDeposit(deposit.id, "Vote BilletEvent");
  } else if (status === "rejected") {
    await storage.claimDepositRejection(deposit.id);
  } else if (deposit.status === "pending") {
    await storage.updateDeposit(deposit.id, { status: "processing" });
  }
  if (status === "approved" || status === "rejected") {
    await storage.clearDrimPayStatusCheckCount(deposit.id).catch(() => undefined);
  }
  return (await storage.getDeposit(deposit.id)) || deposit;
}

let drimPayStatusReconciliationRunning = false;

export async function reconcilePendingDrimPayDeposits() {
  if (drimPayStatusReconciliationRunning || !isDrimPayConfigured()) return;
  drimPayStatusReconciliationRunning = true;
  try {
    const pendingDeposits = await storage.getPendingDrimPayDeposits();
    for (const deposit of pendingDeposits) {
      if (!deposit.drimpayReference) continue;

      let attempt: number;
      try {
        attempt = await storage.incrementDrimPayStatusCheckCount(deposit.id);
      } catch (error: any) {
        console.error(`[drimpay] failed to record status check for deposit #${deposit.id}:`, error?.message || error);
        continue;
      }

      if (attempt > DRIMPAY_MAX_PAYIN_STATUS_CHECKS) {
        await storage.claimDepositRejection(deposit.id);
        await storage.clearDrimPayStatusCheckCount(deposit.id).catch(() => undefined);
        continue;
      }

      try {
        const providerStatus = await drimPayGetPayin(deposit.drimpayReference);
        const updated = await reconcileDrimPayDeposit(deposit, providerStatus);
        if (updated.status === "approved" || updated.status === "rejected") continue;
        if (attempt === DRIMPAY_MAX_PAYIN_STATUS_CHECKS) {
          await storage.claimDepositRejection(deposit.id);
          await storage.clearDrimPayStatusCheckCount(deposit.id).catch(() => undefined);
          console.info(`[drimpay] deposit #${deposit.id} marked failed after five status checks`);
        }
      } catch (error: any) {
        console.error(`[drimpay] automatic status check ${attempt}/${DRIMPAY_MAX_PAYIN_STATUS_CHECKS} failed for deposit #${deposit.id}:`, error?.message || error);
        if (attempt === DRIMPAY_MAX_PAYIN_STATUS_CHECKS) {
          await storage.claimDepositRejection(deposit.id);
          await storage.clearDrimPayStatusCheckCount(deposit.id).catch(() => undefined);
          console.info(`[drimpay] deposit #${deposit.id} marked failed after five status checks`);
        }
      }
    }
  } catch (error: any) {
    console.error("[drimpay] automatic deposit reconciliation failed:", error?.message || error);
  } finally {
    drimPayStatusReconciliationRunning = false;
  }
}

async function reconcileDrimPayPayout(
  withdrawal: Withdrawal,
  response: Record<string, any>,
) {
  const data = unwrapDrimPayResponse(response);
  if (data.amount !== undefined && Number(data.amount) !== withdrawal.netAmount) {
    throw new Error("Le montant confirmé par DrimPay ne correspond pas au retrait.");
  }
  if (data.country_code && String(data.country_code).toUpperCase() !== withdrawal.country.toUpperCase()) {
    throw new Error("Le pays confirmé par DrimPay ne correspond pas au retrait.");
  }
  if (
    data.external_ref &&
    withdrawal.drimpayExternalRef &&
    String(data.external_ref) !== withdrawal.drimpayExternalRef
  ) {
    throw new Error("La référence externe DrimPay ne correspond pas au retrait.");
  }
  if (
    data.reference &&
    withdrawal.drimpayReference &&
    String(data.reference) !== withdrawal.drimpayReference
  ) {
    throw new Error("La référence DrimPay ne correspond pas au retrait.");
  }

  const status = mapDrimPayStatus(data.status);
  if (status === "approved" || status === "rejected") {
    await storage.claimWithdrawalFinalization(withdrawal.id, status);
  } else if (withdrawal.status !== "approved" && withdrawal.status !== "rejected") {
    await storage.updateWithdrawal(withdrawal.id, {
      status: "processing",
      ...(data.reference ? { drimpayReference: String(data.reference) } : {}),
    });
  }
  return (await storage.getWithdrawal(withdrawal.id)) || withdrawal;
}

declare module "express-session" {
  interface SessionData {
    userId: number;
    adminPinVerifiedForUserId?: number;
    registrationCaptchaId?: string;
    loginCaptchaId?: string;
    sendavapayOtpFlows?: Record<string, string>;
  }
}

const PgSession = ConnectPgSimple(session);
const sessionDatabaseUrl = databaseUrl;
const sessionSecret = process.env.SESSION_SECRET;

if (!sessionDatabaseUrl) {
  throw new Error("SUPABASE_DATABASE_URL or DATABASE_URL is not configured for session storage.");
}
if (!sessionSecret) {
  throw new Error("SESSION_SECRET must be configured.");
}

async function enforceSecurityRateLimits(
  action: string,
  clientKey: string,
  accountIdentifier: string | undefined,
  ipLimit: number,
  accountLimit: number,
  windowMs: number,
): Promise<{ allowed: boolean; retryAfterSeconds: number; keyHashes: string[] }> {
  const keyHashes = getSecurityRateLimitKeys(
    sessionSecret as string,
    action,
    clientKey,
    accountIdentifier,
  );
  const limits = accountIdentifier ? [ipLimit, accountLimit] : [ipLimit];
  let retryAfterSeconds = 0;
  let allowed = true;

  for (let index = 0; index < keyHashes.length; index += 1) {
    const result = await storage.consumeSecurityRateLimit(keyHashes[index], limits[index], windowMs);
    if (!result.allowed) {
      allowed = false;
      retryAfterSeconds = Math.max(retryAfterSeconds, result.retryAfterSeconds);
    }
  }

  return { allowed, retryAfterSeconds, keyHashes };
}

async function clearSecurityRateLimits(
  action: string,
  clientKey: string,
  accountIdentifier?: string,
): Promise<void> {
  await storage.clearSecurityRateLimits(
    getSecurityRateLimitKeys(
      sessionSecret as string,
      action,
      clientKey,
      accountIdentifier,
    ),
  );
}

const SENSITIVE_SETTING_KEYS = new Set([
  "sendavapayWebhookSecret",
  "omnipayCallbackKey",
  "westpayWebhookSecret",
  "ashtechWebhookSecret",
  "clapayWebhookSecret",
  "clapayWebhookUniqueKey",
]);
const INPAY_COUNTRY_CODES = ["SN", "ML", "CI", "BF", "TG", "BJ", "GH", "CM", "CG", "KE", "TZ", "UG", "ZA"];
const INPAY_MERCHANT_SETTING_KEYS = new Set(
  INPAY_COUNTRY_CODES.map((country) => `inpayMerchantId_${country}`),
);
const PUBLIC_SETTING_KEYS = new Set([
  "supportLink", "supportType", "supportLabel",
  "support2Link", "support2Type", "support2Label",
  "channelLink", "channelType", "channelLabel",
  "groupLink", "groupType", "groupLabel", "noticeText", "popupButtonLabel",
  "supportEnabled", "support2Enabled", "channelEnabled", "groupEnabled",
  "signupBonus", "dailyCheckinBonus", "minDeposit", "minWithdrawal", "withdrawalFees",
  "disableSundayWithdrawals",
  "maxWithdrawalsPerDay", "withdrawalStartHour", "withdrawalEndHour",
  "level1Commission", "level2Commission", "level3Commission",
  "depositCommissionLevel1",
  "sendavapayEnabled", "sendavapayChannelName",
  "westpayEnabled", "westpayChannelName", "westpayCountries",
  "ppayprosPayinEnabled", "ppayprosPayinCountries", "ppayprosPayoutEnabled",
  "ppayprosPayinCiConfirmed", "ppayprosPayoutTgConfirmed", "ppayprosPayoutCiConfirmed",
  "ashtechEnabled", "ashtechChannelName", "ashtechCountries",
  "drimpayPayinEnabled", "drimpayPayoutEnabled",
  "drimpayPayinCountries", "drimpayPayoutCountries",
  "inpayEnabled", "inpayChannelName", "inpayCountries",
  "clapayPayinEnabled", "clapayPayinCountries",
  "clapayPayoutEnabled", "clapayPayoutCountries",
]);
const ADMIN_SETTING_KEYS = new Set([
  ...Array.from(PUBLIC_SETTING_KEYS),
  "popupMessage", "popupImage",
  "depositBonusEnabled", "depositBonusDay", "depositBonusPercent",
  "teamBonusDay", "teamBonusPercent",
  "disableAllWithdrawals", "withdrawalBlockReason",
  "sendavapayWebhookSecret", "omnipayCallbackKey",
  "westpayWebhookSecret",
  "ashtechWebhookSecret",
  ...Array.from(INPAY_MERCHANT_SETTING_KEYS),
]);
const MASKED_SETTING_VALUE = "********";

function publicSettings(settings: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(settings).filter(([key]) => PUBLIC_SETTING_KEYS.has(key)),
  );
}

function adminSettings(settings: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(settings)
      .filter(([key]) => ADMIN_SETTING_KEYS.has(key))
      .map(([key, value]) => [
      key,
      SENSITIVE_SETTING_KEYS.has(key) && value ? MASKED_SETTING_VALUE : value,
      ]),
  );
}

function sanitizeUserForClient(user: User): Omit<User, "password" | "adminPin"> {
  const safeUser = Object.fromEntries(
    Object.entries(user).filter(([key]) => key !== "password" && key !== "adminPin"),
  );
  return safeUser as Omit<User, "password" | "adminPin">;
}

function paymentUserSummary(user: User) {
  return {
    id: user.id,
    fullName: user.fullName,
    phone: user.phone,
    country: user.country,
    isPromoter: user.isPromoter,
  };
}

function sanitizeDepositReview(deposit: Deposit & { user: User }) {
  return {
    ...sanitizeDepositForClient(deposit),
    user: paymentUserSummary(deposit.user),
  };
}

function sanitizeWithdrawalReview(withdrawal: Withdrawal & { user: User }) {
  const { user, ...withdrawalData } = withdrawal;
  return {
    ...sanitizeWithdrawalForClient(withdrawalData),
    user: paymentUserSummary(user),
  };
}

function normalizePaymentUssdCode(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "string") throw new Error("Code USSD invalide");
  const normalized = value.trim();
  if (!normalized) return null;
  if (normalized.length > 200) throw new Error("Le code USSD ne peut pas dépasser 200 caractères");

  const withoutAmountTokens = normalized.replace(/\{(?:montant|amount)\}/gi, "");
  if (/[{}]/.test(withoutAmountTokens) || !/^[0-9*#+\s]*$/.test(withoutAmountTokens)) {
    throw new Error("Le code USSD ne peut contenir que des chiffres, * et #, avec le marqueur {montant}");
  }
  return normalized;
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Non authentifié" });
  }
  void storage.getUser(req.session.userId).then((user) => {
    if (!user || user.isBanned) {
      req.session.destroy(() => undefined);
      return res.status(user?.isBanned ? 403 : 401).json({
        message: user?.isBanned ? "Compte suspendu" : "Non authentifié",
      });
    }
    next();
  }).catch(next);
}

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Non authentifié" });
  }
  const user = await storage.getUser(req.session.userId);
  if (!user?.isAdmin || user.isBanned) {
    return res.status(403).json({ message: "Accès refusé" });
  }
  if (!hasAdminPinVerification(user, req.session)) {
    return res.status(403).json({ message: "Vérifiez votre code PIN administrateur pour continuer." });
  }
  if (!user.isSuperAdmin && !canNonSuperAdminAccessAdminRoute(req.method, req.path)) {
    return res.status(403).json({
      message: "Cette section ou cette action est réservée au super administrateur.",
    });
  }
  next();
}

async function requireBanker(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Non authentifié" });
  }
  const user = await storage.getUser(req.session.userId);
  if (!user || user.isBanned || !canAccessBankerRoute(user, req.method, req.path)) {
    return res.status(403).json({
      message: "Accès refusé",
    });
  }
  next();
}

function regenerateSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Trust proxy for production HTTPS (Replit deployment)
  app.set("trust proxy", 1);

  app.use(
    session({
      store: new PgSession({
        pool,
        tableName: "session",
        createTableIfMissing: true,
        pruneSessionInterval: 60 * 60,
      }),
       secret: sessionSecret as string,
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      },
    })
  );

  // Protect cookie-authenticated state changes against cross-site request forgery.
  // Signed provider callbacks authenticate themselves and do not use browser sessions.
  app.use((req, res, next) => {
    if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method) || !req.path.startsWith("/api/")) {
      return next();
    }
    if (req.path.startsWith("/api/webhooks/")) return next();
    if (req.get("sec-fetch-site")?.toLowerCase() === "cross-site") {
      return res.status(403).json({ message: "Origine de requête non autorisée" });
    }

    const source = req.get("origin") || req.get("referer");
    if (!source) {
      return res.status(403).json({ message: "Origine de requête non vérifiable" });
    }
    try {
      const requestOrigin = new URL(`${req.protocol}://${req.get("host")}`).origin;
      if (new URL(source).origin !== requestOrigin) {
        return res.status(403).json({ message: "Origine de requête non autorisée" });
      }
    } catch {
      return res.status(403).json({ message: "Origine de requête non autorisée" });
    }
    next();
  });

  const bankClosedMessage = "La banque n'est pas ouverte pour le moment.";
  app.use((req, res, next) => {
    const path = req.path;
    const requestBody = req.body && typeof req.body === "object"
      ? req.body as Record<string, unknown>
      : {};
    const isRobotPaySource = requestBody.paymentSource === "robotpay" || req.query.source === "robotpay";
    const isRobotPayRequest =
      /^\/api\/deposit\/provider(?:\/|$)/.test(path) ||
      /^\/api\/drimpay\/(?:operators|payin)(?:\/|$)/.test(path) ||
      /^\/api\/clapay\/(?:operators|payin)(?:\/|$)/.test(path) ||
      /^\/api\/deposits\/\d+\/drimpay-status$/.test(path) ||
      /^\/api\/deposits\/\d+\/clapay-status$/.test(path) ||
      (isRobotPaySource && /^\/api\/(?:deposits|payment-numbers|ashtechpay|sendavapay)(?:\/|$)/.test(path));
    const isPaymentRequest =
      /^\/api\/deposits(?:\/|$)/.test(path) ||
      /^\/api\/(?:payment-channels|payment-numbers)(?:\/|$)/.test(path) ||
      /^\/api\/deposit\/provider(?:\/|$)/.test(path) ||
      /^\/api\/(?:drimpay|clapay|ashtechpay|sendavapay)(?:\/|$)/.test(path);
    if (!isPaymentRequest) return next();

    const originalJson = res.json.bind(res);
    res.json = ((body: unknown) => {
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return originalJson(body);
      }

      const responseBody = body as Record<string, unknown>;
      // Ashtech's 400 response is a normal next step in its OTP flow.
      if (path === "/api/ashtechpay/collect" && responseBody.error === "otp_required") {
        return originalJson(body);
      }

      const terminalFailure = ["rejected", "failed", "expired", "cancelled", "canceled"].includes(
        String(responseBody.status || "").trim().toLowerCase(),
      );
      if (res.statusCode < 400 && !terminalFailure) return originalJson(body);

      const errorMessage = responseBody.message
        ?? responseBody.error
        ?? (terminalFailure
          ? `Le fournisseur a refusé le paiement (statut : ${String(responseBody.status)})`
          : `HTTP ${res.statusCode}`);
      void sendTelegramPaymentError({
        path,
        method: req.method,
        status: res.statusCode,
        error: errorMessage,
        userId: req.session?.userId,
        amount: requestBody.amount,
        country: requestBody.country,
        operator: requestBody.operator ?? requestBody.operatorName,
      }).catch((notificationError) => {
        console.error("[telegram] RobotPay error notification failed:", notificationError.message);
      });
      return originalJson(isRobotPayRequest
        ? { ...responseBody, message: bankClosedMessage }
        : body);
    }) as typeof res.json;
    next();
  });

  app.use(async (req, res, next) => {
    try {
      const blockedIps = await getCachedBlockedIps();
      if (blockedIps.includes(getClientKey(req))) {
        return res.status(403).json({ message: "Accès bloqué pour cette adresse IP" });
      }
      next();
    } catch (error) {
      console.error("[security] IP block check failed:", error);
      next();
    }
  });

  // Auth routes
  app.get("/api/auth/register-captcha", (req, res) => {
    registrationCaptchaService.invalidate(req.session.registrationCaptchaId);
    const clientKey = req.ip || getClientKey(req);
    const challenge = registrationCaptchaService.issue(req.sessionID, clientKey);
    if (!challenge.ok) {
      res.setHeader("Retry-After", String(challenge.retryAfterSeconds));
      return res.status(429).json({ message: "Trop de demandes de code. Réessayez dans quelques minutes." });
    }

    req.session.registrationCaptchaId = challenge.challengeId;
    res
      .status(200)
      .set({
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Pragma": "no-cache",
        "X-Content-Type-Options": "nosniff",
        "X-Registration-Captcha-Id": challenge.challengeId,
      })
      .send(challenge.svg);
  });

  app.get("/api/auth/login-captcha", (req, res) => {
    registrationCaptchaService.invalidate(req.session.loginCaptchaId);
    const clientKey = req.ip || getClientKey(req);
    const challenge = registrationCaptchaService.issue(req.sessionID, clientKey);
    if (!challenge.ok) {
      res.setHeader("Retry-After", String(challenge.retryAfterSeconds));
      return res.status(429).json({ message: "Trop de demandes de code. Réessayez dans quelques minutes." });
    }

    req.session.loginCaptchaId = challenge.challengeId;
    res
      .status(200)
      .set({
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Pragma": "no-cache",
        "X-Content-Type-Options": "nosniff",
        "X-Login-Captcha-Id": challenge.challengeId,
      })
      .send(challenge.svg);
  });

  app.post("/api/auth/register", async (req, res) => {
    try {
      const requestBody = req.body && typeof req.body === "object"
        ? req.body as Record<string, unknown>
        : {};
      const clientKey = req.ip || getClientKey(req);
      const accountIdentifier = normalizeAuthAccountIdentifier(
        requestBody.phone,
        requestBody.country,
      );
      const registrationLimit = registrationCaptchaService.recordRegistrationSubmission(clientKey);
      if (!registrationLimit.allowed) {
        res.setHeader("Retry-After", String(registrationLimit.retryAfterSeconds));
        return res.status(429).json({ message: "Trop de tentatives d’inscription. Réessayez plus tard." });
      }
      const sharedRegistrationLimit = await enforceSecurityRateLimits(
        "auth-registration",
        clientKey,
        accountIdentifier,
        REGISTRATION_SUBMISSION_LIMIT,
        REGISTRATION_SUBMISSION_LIMIT,
        REGISTRATION_SUBMISSION_WINDOW_MS,
      );
      if (!sharedRegistrationLimit.allowed) {
        res.setHeader("Retry-After", String(sharedRegistrationLimit.retryAfterSeconds));
        return res.status(429).json({ message: "Trop de tentatives d’inscription. Réessayez plus tard." });
      }

      const captchaChallengeId = typeof requestBody.captchaChallengeId === "string"
        ? requestBody.captchaChallengeId
        : "";
      const captchaCode = typeof requestBody.captchaCode === "string"
        ? requestBody.captchaCode
        : "";
      if (
        !captchaChallengeId
        || captchaChallengeId !== req.session.registrationCaptchaId
        || !registrationCaptchaService.verify(captchaChallengeId, req.sessionID, captchaCode)
      ) {
        return res.status(400).json({ message: "Code de vérification incorrect ou expiré. Actualisez-le et réessayez." });
      }
      delete req.session.registrationCaptchaId;

      const country = typeof requestBody.country === "string"
        ? requestBody.country.trim().toUpperCase()
        : requestBody.country;
      const activeCountries = await storage.getActiveCountries();
      if (typeof country !== "string" || !activeCountries.some((item) => item.code.toUpperCase() === country)) {
        return res.status(400).json({ message: "Sélectionnez un pays disponible." });
      }
      const beninRegistration = country === "BJ";
      const normalizedPhone = beninRegistration
        ? normalizeBeninPhone(requestBody.phone)
        : requestBody.phone;
      if (beninRegistration && !normalizedPhone) {
        return res.status(400).json({
          message: "Numéro béninois invalide : saisissez 8 chiffres locaux ou 01 suivi de 8 chiffres.",
        });
      }
      const data = registerSchema.parse({
        fullName: requestBody.fullName,
        phone: normalizedPhone,
        country,
        password: requestBody.password,
        invitationCode: requestBody.invitationCode,
      });

      const phoneCandidates = new Set([data.phone]);
      if (data.country === "BJ") {
        const localDigits = data.phone.startsWith("01") ? data.phone.slice(2) : data.phone;
        for (const candidate of [
          localDigits,
          `229${data.phone}`,
          `+229${data.phone}`,
          `229${localDigits}`,
          `+229${localDigits}`,
        ]) {
          phoneCandidates.add(candidate);
        }
      }
      for (const candidate of Array.from(phoneCandidates)) {
        const existing = await storage.getUserByPhone(candidate, data.country);
        if (existing) {
          return res.status(400).json({ message: "Ce numéro est déjà utilisé" });
        }
      }

      let referredBy: string | undefined;
      if (data.invitationCode && data.invitationCode.trim()) {
        const cleanCode = data.invitationCode.trim().toUpperCase();
        const referrer = await storage.getUserByReferralCode(cleanCode);
        if (!referrer) {
          return res.status(400).json({ message: "Code d'invitation invalide" });
        }
        referredBy = cleanCode;
      }

      const user = await storage.createUser({
        fullName: data.fullName,
        phone: data.phone,
        country: data.country,
        password: data.password,
        referredBy,
      });

      await regenerateSession(req);
      req.session.userId = user.id;
      res.json({ user: sanitizeUserForClient(user) });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.issues[0]?.message || "Données invalides" });
      }
      res.status(500).json({ message: error.message || "Erreur serveur" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    if (checkBruteForce(req, res)) return;
    const clientKey = req.ip || getClientKey(req);
    const requestBody = req.body && typeof req.body === "object"
      ? req.body as Record<string, unknown>
      : {};
    const accountIdentifier = normalizeAuthAccountIdentifier(
      requestBody.phone,
      requestBody.country,
    );
    try {
      const loginLimit = registrationCaptchaService.recordLoginSubmission(clientKey);
      if (!loginLimit.allowed) {
        res.setHeader("Retry-After", String(loginLimit.retryAfterSeconds));
        return res.status(429).json({ message: "Trop de tentatives de connexion. Réessayez plus tard." });
      }
      const sharedLoginLimit = await enforceSecurityRateLimits(
        "auth-login",
        clientKey,
        accountIdentifier,
        LOGIN_SUBMISSION_LIMIT,
        LOGIN_SUBMISSION_LIMIT,
        LOGIN_SUBMISSION_WINDOW_MS,
      );
      if (!sharedLoginLimit.allowed) {
        res.setHeader("Retry-After", String(sharedLoginLimit.retryAfterSeconds));
        return res.status(429).json({ message: "Trop de tentatives de connexion. Réessayez plus tard." });
      }

      const data = loginSchema.parse(req.body);
      if (
        data.captchaChallengeId !== req.session.loginCaptchaId
        || !registrationCaptchaService.verify(data.captchaChallengeId, req.sessionID, data.captchaCode)
      ) {
        return res.status(400).json({ message: "Code de vérification incorrect ou expiré. Actualisez-le et réessayez." });
      }
      delete req.session.loginCaptchaId;

      const country = data.country.toUpperCase();
      const phoneCandidates = new Set([data.phone]);
      if (country === "BJ") {
        const normalizedPhone = normalizeBeninPhone(data.phone);
        if (normalizedPhone) {
          const localDigits = normalizedPhone.slice(2);
          for (const candidate of [
            normalizedPhone,
            localDigits,
            `229${normalizedPhone}`,
            `+229${normalizedPhone}`,
            `229${localDigits}`,
            `+229${localDigits}`,
          ]) {
            phoneCandidates.add(candidate);
          }
        }
      }

      let user;
      for (const phone of Array.from(phoneCandidates)) {
        user = await storage.getUserByPhone(phone, country);
        if (user) break;
      }

      // Administrators may select any country at login. Regular users must
      // still authenticate with the country saved on their account.
      if (!user) {
        for (const phone of Array.from(phoneCandidates)) {
          const adminCandidate = await storage.getUserByPhoneAnyCountry(phone);
          if (adminCandidate?.isAdmin) {
            user = adminCandidate;
            break;
          }
        }
      }

      if (!user) {
        recordFailedAttempt(req);
        return res.status(400).json({ message: "Identifiants incorrects" });
      }

      const validPassword = await verifyPassword(data.password, user.password);
      if (!validPassword) {
        recordFailedAttempt(req);
        return res.status(400).json({ message: "Identifiants incorrects" });
      }

      if (user.isBanned) {
        return res.status(403).json({ message: "Compte suspendu" });
      }

      clearFailedAttempts(req);
      await clearSecurityRateLimits("auth-login", clientKey, accountIdentifier);
      await regenerateSession(req);
      req.session.userId = user.id;
      if (user.isAdmin) {
        void sendTelegramMessage(
          [
            "🔐 <b>Connexion administrateur</b>",
            `Administrateur : ${formatTelegramValue(user.fullName)}`,
            `Pays : ${formatTelegramValue(user.country)}`,
            `Adresse IP : ${formatTelegramValue(getClientKey(req))}`,
          ].join("\n"),
        ).catch((error) => console.error("[telegram] admin login notification failed:", error.message));
      }
      res.json({ user: sanitizeUserForClient(user) });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.issues[0]?.message || "Données invalides" });
      }
      res.status(500).json({ message: error.message || "Erreur serveur" });
    }
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Non authentifié" });
    }
    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(401).json({ message: "Non authentifié" });
    }
    if (user.isBanned) {
      req.session.destroy(() => undefined);
      return res.status(403).json({ message: "Compte suspendu" });
    }
    res.json({ user: sanitizeUserForClient(user) });
  });

  app.patch("/api/profile/email", requireAuth, async (req, res) => {
    const emailSchema = z.preprocess(
      (value) => typeof value === "string" ? value.trim() : value,
      z.union([z.string().email().max(254), z.literal("")]),
    );
    const parsed = emailSchema.safeParse(req.body?.email);
    if (!parsed.success) {
      return res.status(400).json({ message: "Adresse e-mail invalide." });
    }

    try {
      const updatedUser = await storage.updateUser(req.session.userId!, {
        email: parsed.data || null,
      });
      return res.json({ user: sanitizeUserForClient(updatedUser) });
    } catch (error: any) {
      return res.status(500).json({ message: error.message || "Impossible d’enregistrer l’adresse e-mail." });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  app.post("/api/change-password", requireAuth, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body ?? {};
      const clientKey = getClientKey(req);
      const accountIdentifier = `user:${req.session.userId!}`;
      const passwordChangeLimit = await enforceSecurityRateLimits(
        "password-change",
        clientKey,
        accountIdentifier,
        20,
        5,
        ADMIN_PIN_BLOCK_DURATION_MS,
      );
      if (!passwordChangeLimit.allowed) {
        res.setHeader("Retry-After", String(passwordChangeLimit.retryAfterSeconds));
        return res.status(429).json({ message: "Trop de tentatives. Réessayez plus tard." });
      }
      
      if (typeof currentPassword !== "string" || !currentPassword) {
        return res.status(400).json({ message: "Veuillez remplir tous les champs" });
      }

      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "Utilisateur non trouve" });
      }

      const result = await changeUserPassword(
        currentPassword,
        newPassword,
        user.password,
        (password) => storage.updateUser(user.id, { password }),
      );
      if (result === "invalid_new_password") {
        return res.status(400).json({ message: "Le nouveau mot de passe doit contenir entre 6 et 128 caractères." });
      }
      if (result === "incorrect_current_password") {
        return res.status(400).json({ message: "Mot de passe actuel incorrect" });
      }

      await clearSecurityRateLimits("password-change", clientKey, accountIdentifier);
      await new Promise<void>((resolve, reject) => {
        req.session.regenerate((error) => {
          if (error) return reject(error);
          req.session.userId = user.id;
          req.session.save((saveError) => saveError ? reject(saveError) : resolve());
        });
      });
      res.json({ success: true, message: "Mot de passe modifié. Les autres sessions ont été déconnectées." });
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Erreur serveur" });
    }
  });

  // Products
  app.get("/api/products", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(401).json({ message: "Non authentifié" });

      const products = (await storage.getProducts())
        .filter(product => isProductAvailableForCountry(product, user.country));
      const userProductsList = await storage.getUserProducts(req.session.userId!);
      const allUserProductsList = await storage.getAllUserProducts(req.session.userId!);
      const stockCounts = await storage.getProductStockCounts(products.map((product) => product.id));
      const activityPurchases = allUserProductsList.map(({ userProduct, product }) => ({
        productType: userProduct.purchaseProductType ?? product.productType,
        launchDate: userProduct.purchaseLaunchDate ?? product.launchDate,
        launchTime: userProduct.purchaseLaunchTime ?? product.launchTime,
        assignedByAdmin: userProduct.assignedByAdmin,
      }));
      const paidPurchaseProductIds = new Set(
        allUserProductsList
          .filter(({ userProduct, product }) => !userProduct.assignedByAdmin && !product.isFree)
          .map(({ userProduct }) => userProduct.productId),
      );
      
      const productCounts = new Map<number, number>();
      userProductsList.forEach(up => {
        if (up.isActive) {
          productCounts.set(up.productId, (productCounts.get(up.productId) || 0) + 1);
        }
      });
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const canClaimFree = !user?.lastFreeProductClaim || 
        new Date(user.lastFreeProductClaim) < today;

      const productsWithOwnership = products.map((product) => {
        const { purchaseLimitPerUser, ...publicProduct } = product;
        return {
          ...publicProduct,
          isOwned: productCounts.has(product.id),
          ownedCount: productCounts.get(product.id) || 0,
          canClaimFree: product.isFree && canClaimFree,
          stockCount: stockCounts[product.id] || 0,
          purchaseLimitReached: hasReachedProductPurchaseLimit(
            purchaseLimitPerUser,
            paidPurchaseProductIds.has(product.id) ? 1 : 0,
          ),
          canPurchaseThisLaunch: product.productType !== "activity"
            || !hasPurchasedActivityLaunch(product.launchDate, product.launchTime, activityPurchases),
        };
      });

      res.json(productsWithOwnership);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/products/:id/purchase", requireAuth, async (req, res) => {
    try {
      const productId = parseInt(getRouteParam(req.params.id));
      const product = await storage.getProduct(productId);
      
      if (!product) {
        return res.status(404).json({ message: "Produit non trouvé" });
      }
      if (!product.isActive) {
        return res.status(409).json({ message: "Ce produit n’est plus disponible." });
      }

      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(401).json({ message: "Non authentifié" });
      if (!isProductAvailableForCountry(product, user.country)) {
        return res.status(409).json({ message: "Ce produit d’activité n’est pas encore disponible." });
      }
      
      if (product.isFree) {
        return res.status(400).json({ message: "Utilisez /claim-free pour ce produit" });
      }

      const userProduct = await storage.purchaseProduct(req.session.userId!, productId);
      res.json(userProduct);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/products/:id/claim-free", requireAuth, async (req, res) => {
    try {
      const productId = parseInt(getRouteParam(req.params.id));
      const product = await storage.getProduct(productId);
      
      if (!product || !product.isFree) {
        return res.status(400).json({ message: "Produit non valide" });
      }
      if (!product.isActive) {
        return res.status(409).json({ message: "Ce produit n’est plus disponible." });
      }

      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(401).json({ message: "Non authentifié" });
      }
      if (!isProductAvailableForCountry(product, user.country)) {
        return res.status(409).json({ message: "Ce produit d’activité n’est pas encore disponible." });
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (user.lastFreeProductClaim && new Date(user.lastFreeProductClaim) >= today) {
        return res.status(400).json({ message: "Déjà réclamé aujourd'hui" });
      }

      await storage.adjustBalance(user.id, "deposit", product.dailyEarnings);
      await storage.updateUser(user.id, { lastFreeProductClaim: new Date() });

      await storage.createTransaction({
        userId: user.id,
        type: "free_claim",
        amount: product.dailyEarnings.toString(),
        description: "Bonus produit gratuit",
      });

      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Get user's purchased products
  app.get("/api/user/products", requireAuth, async (req, res) => {
    try {
      const userProductsList = await storage.getAllUserProducts(req.session.userId!);
      
      const formattedProducts = userProductsList
        .filter(up => !up.userProduct.isRevoked)
        .map(up => ({
        id: up.userProduct.id,
        productId: up.userProduct.productId,
        purchasedAt: up.userProduct.purchaseDate,
        daysRemaining: up.userProduct.daysRemaining,
        totalEarned: up.userProduct.totalEarned,
        payoutMode: up.userProduct.payoutMode,
        prepaidEarnings: up.userProduct.purchasePrepaidEarnings ?? (
          up.userProduct.payoutMode === "daily" ? up.userProduct.totalEarned : 0
        ),
        totalReturn: up.userProduct.purchaseTotalReturn ?? up.product.totalReturn,
        status: up.userProduct.isActive ? 'active' : 'completed',
        productType: up.product.productType,
        product: up.product
        }));
      
      res.json(formattedProducts);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Product earnings are only credited once the position reaches maturity.
  app.post("/api/user/collect-earnings", requireAuth, async (req, res) => {
    return res.json({
      success: true,
      collected: 0,
      productsCollected: 0,
      message: "Les gains des produits sont versés uniquement à l’échéance.",
    });
  });

  // Payment Channels
  app.get("/api/payment-channels", requireAuth, async (req, res) => {
    try {
      const [channels, settings] = await Promise.all([
        storage.getPaymentChannels(),
        storage.getSettings(),
      ]);

      const sendavapayEnabled = settings.sendavapayEnabled === "true";
      const sendavapayChannelName = settings.sendavapayChannelName || "SendavaPay";
      // Build virtual gateway channels when enabled in settings
      const virtualChannels: any[] = [];
      if (sendavapayEnabled) {
        virtualChannels.push({
          id: -2,
          name: sendavapayChannelName,
          redirectUrl: "",
          isApi: true,
          isActive: true,
          gateway: "sendavapay",
        });
      }
      const westpayEnabled = settings.westpayEnabled === "true";
      const westpayChannelName = settings.westpayChannelName || "WestPay";
      if (westpayEnabled) {
        virtualChannels.push({
          id: -3,
          name: westpayChannelName,
          redirectUrl: "",
          isApi: true,
          isActive: true,
          gateway: "westpay",
        });
      }
      const inpayEnabled = settings.inpayEnabled === "true";
      const inpayChannelName = settings.inpayChannelName || "InPay";
      if (inpayEnabled) {
        virtualChannels.push({
          id: -4,
          name: inpayChannelName,
          redirectUrl: "",
          isApi: true,
          isActive: true,
          gateway: "inpay",
        });
      }

      // Manual channels created by admin (no gateway auto-processing)
      const manualChannels = channels.map((ch) => ({ ...ch, gateway: null }));

      res.json([...virtualChannels, ...manualChannels]);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Staking Products (public)
  app.get("/api/staking/products", requireAuth, async (req, res) => {
    try {
      const all = await storage.getActiveStakingProducts();
      res.json(all);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/staking/purchase/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(getRouteParam(req.params.id));
      const staking = await storage.purchaseStaking(req.session.userId!, id);
      res.json(staking);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/staking/my", requireAuth, async (req, res) => {
    try {
      const stakings = await storage.getUserStakings(req.session.userId!);
      res.json(stakings);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Admin Staking
  app.get("/api/admin/staking/products", requireAdmin, async (req, res) => {
    try {
      const all = await storage.getStakingProducts();
      res.json(all);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/admin/staking/products", requireAdmin, async (req, res) => {
    try {
      const { name, description, price, returnAmount, lockDays, launchDate, imageUrl, isActive } = req.body;
      if (!name || !price || !returnAmount || !lockDays) {
        return res.status(400).json({ message: "Champs requis : nom, prix, retour, durée" });
      }
      const sp = await storage.createStakingProduct({
        name, description: description || null,
        price: parseInt(price),
        returnAmount: parseInt(returnAmount),
        lockDays: parseInt(lockDays),
        launchDate: launchDate ? new Date(launchDate) : null,
        imageUrl: imageUrl || null,
        isActive: isActive !== false,
        createdBy: req.session.userId,
      });
      res.json(sp);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.put("/api/admin/staking/products/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(getRouteParam(req.params.id));
      const { name, description, price, returnAmount, lockDays, launchDate, imageUrl, isActive } = req.body;
      const sp = await storage.updateStakingProduct(id, {
        name, description,
        price: price !== undefined ? parseInt(price) : undefined,
        returnAmount: returnAmount !== undefined ? parseInt(returnAmount) : undefined,
        lockDays: lockDays !== undefined ? parseInt(lockDays) : undefined,
        launchDate: launchDate ? new Date(launchDate) : (launchDate === null ? null : undefined),
        imageUrl, isActive,
      });
      res.json(sp);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/admin/staking/products/:id", requireAdmin, async (req, res) => {
    try {
      await storage.deleteStakingProduct(parseInt(getRouteParam(req.params.id)));
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/admin/staking/stakings", requireAdmin, async (req, res) => {
    try {
      const all = await storage.getAllUserStakings();
      res.json(all.map((staking) => ({
        ...staking,
        user: {
          id: staking.user.id,
          fullName: staking.user.fullName,
          phone: staking.user.phone,
          country: staking.user.country,
        },
      })));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Payment Numbers (public — filtered by country)
  app.get("/api/payment-numbers", requireAuth, async (req, res) => {
    try {
      const country = typeof req.query.country === "string" ? req.query.country.trim().toUpperCase() : "";
      if (country) {
        const nums = await storage.getPaymentNumbersByCountry(country);
        return res.json(nums);
      }
      const nums = await storage.getPaymentNumbers();
      res.json(nums.filter(n => n.isActive));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Admin Payment Numbers CRUD
  app.get("/api/admin/payment-numbers", requireAdmin, async (req, res) => {
    try {
      const nums = await storage.getPaymentNumbers();
      res.json(nums);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/admin/payment-numbers/statistics", requireAdmin, async (_req, res) => {
    try {
      res.json(await storage.getAdminPaymentNumberStatistics());
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/admin/payment-numbers", requireAdmin, async (req, res) => {
    try {
      const { ownerName, phone, paymentLink, operatorName, country, logoUrl, ussdCode, isActive } = req.body;
      const normalizedLink = typeof paymentLink === "string" ? paymentLink.trim() : "";
      const normalizedUssdCode = normalizePaymentUssdCode(ussdCode);
      if (!ownerName || !operatorName || !country || (!phone && !normalizedLink)) {
        return res.status(400).json({ message: "Renseignez un numéro ou un lien de paiement" });
      }
      let normalizedPhone: string | null = null;
      if (!normalizedLink) {
        normalizedPhone = normalizePaymentDestination(phone);
      } else {
        const parsedUrl = new URL(normalizedLink);
        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          throw new Error("Le lien de paiement doit commencer par http:// ou https://");
        }
      }
      const num = await storage.createPaymentNumber({
        ownerName: String(ownerName).trim().slice(0, 100),
        phone: normalizedPhone,
        paymentLink: normalizedLink || null,
        operatorName: String(operatorName).trim().slice(0, 60),
        country: String(country).trim().toUpperCase(),
        logoUrl: logoUrl || null,
        ussdCode: normalizedUssdCode || null,
        isActive: isActive !== false,
        createdBy: req.session.userId,
      });
      res.json(num);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.put("/api/admin/payment-numbers/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(getRouteParam(req.params.id));
      const { ownerName, phone, paymentLink, operatorName, country, logoUrl, ussdCode, isActive } = req.body;
      const normalizedUssdCode = normalizePaymentUssdCode(ussdCode);
      const normalizedLink = typeof paymentLink === "string" ? paymentLink.trim() : "";
      let normalizedPhone: string | null | undefined;
      if (normalizedLink) {
        const parsedUrl = new URL(normalizedLink);
        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          throw new Error("Le lien de paiement doit commencer par http:// ou https://");
        }
        normalizedPhone = null;
      } else if (phone !== undefined) {
        normalizedPhone = phone ? normalizePaymentDestination(phone) : null;
      }
      const num = await storage.updatePaymentNumber(id, {
        ownerName: ownerName === undefined ? undefined : String(ownerName).trim().slice(0, 100),
        phone: normalizedPhone,
        paymentLink: paymentLink === undefined ? undefined : (normalizedLink || null),
        operatorName: operatorName === undefined ? undefined : String(operatorName).trim().slice(0, 60),
        country: country === undefined ? undefined : String(country).trim().toUpperCase(),
        logoUrl, isActive,
        ussdCode: normalizedUssdCode,
      });
      res.json(num);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/admin/payment-numbers/:id", requireAdmin, async (req, res) => {
    try {
      await storage.deletePaymentNumber(parseInt(getRouteParam(req.params.id)));
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Deposits
  app.post("/api/deposits", requireAuth, async (req, res) => {
    try {
      const { amount, accountName, accountNumber, paymentMethod, country, paymentChannelId, useWestpay, usePpaypros, useInpay, inpayPhone, otpCode,
        paymentNumberId, channelName, screenshot, paymentMessage, reference, paymentSource } = req.body;
      const user = await storage.getUser(req.session.userId!);
      
      if (!user) {
        return res.status(401).json({ message: "Non authentifie" });
      }

      const settings = await storage.getSettings();
      const minDeposit = parseInt(settings.minDeposit || "3500");
       const requestedAmount = typeof amount === "number" ? amount : Number(amount);
       if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
        return res.status(400).json({ message: "Montant invalide" });
       }
       if (requestedAmount < minDeposit) {
        return res.status(400).json({ message: `Montant minimum: ${minDeposit.toLocaleString()} FCFA` });
      }
       if (
         useInpay === true &&
         (!Number.isInteger(requestedAmount) || requestedAmount % 5 !== 0)
       ) {
         return res.status(400).json({
           message: "Le montant InPay doit être un nombre entier multiple de 5 (ex. 300, 305 ou 310 FCFA)",
           inpay: true,
         });
       }

       const parsedDeposit = depositSchema.safeParse({
          amount: requestedAmount,
         accountName, accountNumber, paymentMethod, country,
         paymentChannelId: paymentChannelId === undefined ? undefined : Number(paymentChannelId),
       });
       if (!parsedDeposit.success) {
         return res.status(400).json({ message: parsedDeposit.error.issues[0]?.message || "Données invalides" });
       }
        if (reference !== undefined && reference !== null && typeof reference !== "string") {
          return res.status(400).json({ message: "Référence de paiement invalide" });
        }
        if (paymentMessage !== undefined && paymentMessage !== null && typeof paymentMessage !== "string") {
          return res.status(400).json({ message: "Message de paiement invalide" });
        }
        const normalizedReference = typeof reference === "string" ? reference.trim() : "";
        const normalizedPaymentMessage = typeof paymentMessage === "string" ? paymentMessage.trim() : "";
        const hasManualPaymentNumber = paymentNumberId !== undefined && paymentNumberId !== null;
        if (normalizedReference.length > 120 || normalizedPaymentMessage.length > 2000) {
          return res.status(400).json({ message: "La référence est limitée à 120 caractères et le message à 2 000 caractères." });
        }
       if (!hasManualPaymentNumber && screenshot !== undefined && screenshot !== null) {
         if (
           typeof screenshot !== "string" ||
           screenshot.length > 7_000_000 ||
           !/^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(screenshot)
         ) {
           return res.status(400).json({ message: "Capture invalide ou trop volumineuse (7 Mo maximum)" });
         }
       }
       const normalizedDeposit = parsedDeposit.data;
       let selectedPaymentNumber: Awaited<ReturnType<typeof storage.getPaymentNumber>> | undefined;
        let manualPaymentCurrency = "XOF";
        let manualPaymentCountryLabel = normalizedDeposit.country;
       if (hasManualPaymentNumber) {
         const parsedPaymentNumberId = Number(paymentNumberId);
         if (!Number.isInteger(parsedPaymentNumberId) || parsedPaymentNumberId <= 0) {
           return res.status(400).json({ message: "Numéro de paiement invalide" });
         }
         selectedPaymentNumber = await storage.getPaymentNumber(parsedPaymentNumberId);
         if (
           !selectedPaymentNumber ||
           !selectedPaymentNumber.isActive ||
           selectedPaymentNumber.country.toUpperCase() !== normalizedDeposit.country.toUpperCase()
         ) {
           return res.status(400).json({ message: "Ce numéro de paiement n'est plus disponible pour ce pays" });
         }
          const proofValidation = validateManualDepositProof(
            paymentSource,
            normalizedReference,
            normalizedPaymentMessage,
          );
          if (!proofValidation.valid) {
            return res.status(400).json({ message: proofValidation.message });
         }
          const configuredCountry = (await storage.getCountries()).find(
            (item) => item.code.toUpperCase() === normalizedDeposit.country.toUpperCase(),
          );
          manualPaymentCurrency = configuredCountry?.currency || "XOF";
          manualPaymentCountryLabel = configuredCountry
            ? `${configuredCountry.name} (${configuredCountry.code})`
            : normalizedDeposit.country;
       }

      // ── WestPay: redirect-based hosted-payment flow ─────────────────────────
      const westpayEnabledDeposit = settings.westpayEnabled === "true";
      if (useWestpay && westpayEnabledDeposit) {
        try {
          if (!process.env.WESTPAY_MERCHANT_SLUG) {
            return res.status(400).json({ message: "WestPay non configuré : la variable WESTPAY_MERCHANT_SLUG doit être définie sur le serveur", westpay: true });
          }
          const baseUrl = `${req.protocol}://${req.get("host")}`;
          // Create deposit to get an ID, then build the redirect URL
          const deposit = await storage.createDeposit({
            userId: req.session.userId!,
            amount: normalizedDeposit.amount,
            accountName: normalizedDeposit.accountName || user.fullName,
            accountNumber: normalizedDeposit.accountNumber || user.phone,
            country: normalizedDeposit.country,
            paymentMethod: "WestPay",
            paymentChannelId: normalizedDeposit.paymentChannelId && normalizedDeposit.paymentChannelId > 0 ? normalizedDeposit.paymentChannelId : null,
             status: "pending",
          });
          const callbackUrl = `${baseUrl}/api/westpay/callback?depositId=${deposit.id}`;
          const westpayUrl = westpayBuildUrl({
            amount: normalizedDeposit.amount,
            countryCode: normalizedDeposit.country,
            redirectUrl: callbackUrl,
          });
          return res.json({ deposit: sanitizeDepositForClient(deposit), westpayUrl, westpay: true });
        } catch (westpayError: any) {
          console.error("[westpay] deposit error:", westpayError);
          return res.status(400).json({ message: westpayError.message || "Erreur WestPay", westpay: true });
        }
      }

      // ── PPayPros: country-specific hosted checkout ─────────────────────────
      if (usePpaypros === true) {
        const ppayProsCountry = normalizedDeposit.country.trim().toUpperCase();
        if (!PPAYPROS_COUNTRY_CODES.includes(ppayProsCountry as typeof PPAYPROS_COUNTRY_CODES[number])) {
          return res.status(400).json({ message: "PPayPros n'est pas pris en charge pour ce pays.", ppaypros: true });
        }
        if (!isPpayProsPayinEnabledForCountry(ppayProsCountry, settings)) {
          return res.status(403).json({ message: "Le dépôt PPayPros est désactivé pour ce pays.", ppaypros: true });
        }
        if (user.country.trim().toUpperCase() !== ppayProsCountry) {
          return res.status(400).json({ message: "Le pays sélectionné doit correspondre au pays du compte.", ppaypros: true });
        }
        let ppayProsDepositId: number | null = null;
        try {
          const customerPhone = formatPpayProsPhone(user.phone, ppayProsCountry);
          getPpayProsCredentials(ppayProsCountry);
          const deposit = await storage.createDeposit({
            userId: user.id,
            amount: normalizedDeposit.amount,
            accountName: normalizedDeposit.accountName || user.fullName,
            accountNumber: customerPhone,
            country: ppayProsCountry,
            paymentMethod: "PPayPros",
            paymentChannelId: normalizedDeposit.paymentChannelId && normalizedDeposit.paymentChannelId > 0
              ? normalizedDeposit.paymentChannelId
              : null,
            status: "pending",
          });
          ppayProsDepositId = deposit.id;
          const merchantOrderNo = createPpayProsMerchantOrderNo("payin", deposit.id);
          await storage.updateDeposit(deposit.id, { omnipayReference: merchantOrderNo });
          const baseUrl = getPublicBaseUrl(req);
          const payment = await createPpayProsPayin({
            country: ppayProsCountry,
            merchantOrderNo,
            amountXof: normalizedDeposit.amount,
            customerName: normalizedDeposit.accountName || user.fullName,
            customerPhone,
            customerEmail: `user${user.id}@tonnew.app`,
            notifyUrl: `${baseUrl}/api/webhooks/ppaypros/payin`,
            returnUrl: `${baseUrl}/api/ppaypros/return?depositId=${deposit.id}`,
          });
          const payData = typeof payment.payData === "string" ? payment.payData : "";
          if (payment.payDataType !== "payUrl" || !payData) {
            await storage.claimDepositRejection(deposit.id);
            return res.status(502).json({
              message: "PPayPros n'a pas renvoyé de lien de paiement pour ce dépôt.",
              ppaypros: true,
            });
          }
          let checkoutUrl: URL;
          try {
            checkoutUrl = new URL(payData);
          } catch {
            await storage.claimDepositRejection(deposit.id);
            return res.status(502).json({ message: "PPayPros a renvoyé un lien de paiement invalide.", ppaypros: true });
          }
          if (checkoutUrl.protocol !== "https:") {
            await storage.claimDepositRejection(deposit.id);
            return res.status(502).json({ message: "PPayPros a renvoyé un lien non sécurisé.", ppaypros: true });
          }
          await storage.updateDeposit(deposit.id, {
            omnipayId: payment.payOrderId ? String(payment.payOrderId) : null,
          });
          return res.json({
            deposit: sanitizeDepositForClient(deposit),
            ppayprosUrl: checkoutUrl.toString(),
            ppaypros: true,
          });
        } catch (ppayProsError: any) {
          if (ppayProsError instanceof PpayProsApiError && ppayProsError.providerRejected) {
            // A provider-declared rejection is definitive; transport errors remain pending
            // so a late notification can still be reconciled safely.
            if (ppayProsDepositId !== null) {
              await storage.claimDepositRejection(ppayProsDepositId);
            }
          }
          console.error("[ppaypros] payin error:", ppayProsError.message);
          return res.status(400).json({
            message: ppayProsError.message || "Erreur PPayPros",
            ppaypros: true,
          });
        }
      }

      // ── InPay: redirect-based hosted-payment flow ───────────────────────────
      const inpayEnabledDeposit = settings.inpayEnabled === "true";
      if (useInpay && inpayEnabledDeposit) {
        const normalizedCountry = normalizedDeposit.country.trim().toUpperCase();
        if (!isInpayCountryEnabled(normalizedCountry, settings)) {
          return res.status(400).json({ message: "InPay n'est pas activé pour ce pays", inpay: true });
        }
        if (!isInpayConfigured(normalizedCountry, settings)) {
          return res.status(400).json({
            message: `InPay n'est pas configuré pour ${normalizedCountry} : URL API, merchant ID ou clé API manquant`,
            inpay: true,
          });
        }
        const inpayPhoneValue = typeof inpayPhone === "string" && inpayPhone.trim()
          ? inpayPhone.trim()
          : normalizedDeposit.accountNumber || user.phone;
        const parsedInpayPhone = phoneNumberSchema.safeParse(inpayPhoneValue);
        if (!parsedInpayPhone.success) {
          return res.status(400).json({
            message: "Le numéro du compte est invalide",
            inpay: true,
          });
        }
        const inpayCustomerMobile = parsedInpayPhone.data;

        const inpayDeposit = await storage.createDeposit({
          userId: req.session.userId!,
          amount: normalizedDeposit.amount,
          accountName: normalizedDeposit.accountName || user.fullName,
          accountNumber: inpayCustomerMobile,
          country: normalizedCountry,
          paymentMethod: "InPay",
          paymentChannelId: normalizedDeposit.paymentChannelId && normalizedDeposit.paymentChannelId > 0 ? normalizedDeposit.paymentChannelId : null,
           status: "processing",
        });
        const outTradeNo = inpayCreateOutTradeNo("PAYIN", inpayDeposit.id, user.id);
        const account = getInpayAccount(normalizedCountry, settings);
        try {
          const result = await inpayCreatePayin({
            amount: normalizedDeposit.amount,
            country: normalizedCountry,
            merchantId: account.merchantId,
            apiKey: account.apiKey,
            customerName: normalizedDeposit.accountName || user.fullName,
            customerMobile: inpayCustomerMobile,
            customerEmail: `user${user.id}@tonnew.app`,
            notificationUrl: `${getPublicBaseUrl(req)}/api/webhooks/inpay`,
            outTradeNo,
          });
          const deposit = await storage.updateDeposit(inpayDeposit.id, {
           status: "processing",
            inpayOutTradeNo: outTradeNo,
            inpayOrderNumber: result.orderNumber,
          });
          return res.json({
            deposit: sanitizeDepositForClient(deposit),
            inpayUrl: result.url,
            inpay: true,
          });
        } catch (inpayError: any) {
          await storage.claimDepositRejection(inpayDeposit.id);
          console.error("[inpay] payin error:", inpayError);
          return res.status(400).json({ message: inpayError.message || "Erreur InPay", inpay: true });
        }
      }

      const deposit = await storage.createDeposit({
        userId: req.session.userId!,
         amount: normalizedDeposit.amount,
         accountName: normalizedDeposit.accountName,
         accountNumber: normalizedDeposit.accountNumber,
         country: normalizedDeposit.country,
         paymentMethod: selectedPaymentNumber?.operatorName || normalizedDeposit.paymentMethod,
         paymentChannelId: normalizedDeposit.paymentChannelId && normalizedDeposit.paymentChannelId > 0 ? normalizedDeposit.paymentChannelId : null,
         paymentNumberId: selectedPaymentNumber?.id || null,
         channelName: selectedPaymentNumber
           ? `${selectedPaymentNumber.operatorName} - ${selectedPaymentNumber.paymentLink ? "Lien de paiement" : selectedPaymentNumber.phone}`
           : channelName || null,
         screenshot: selectedPaymentNumber ? null : screenshot || null,
         paymentMessage: normalizedPaymentMessage || null,
         reference: normalizedReference || null,
         status: "pending",
      });

       let telegramNotificationSent: boolean | undefined;
       if (selectedPaymentNumber) {
         const paymentDestination = selectedPaymentNumber.paymentLink || selectedPaymentNumber.phone || "";
          if (!isTelegramConfigured()) {
            telegramNotificationSent = false;
            console.warn("[telegram] manual deposit notification skipped: bot or group is not configured");
          } else {
            try {
              await sendTelegramMessage(buildManualDepositNotification({
                depositId: deposit.id,
                userId: user.id,
                userName: user.fullName,
                userPhone: user.phone,
                payerPhone: normalizedDeposit.accountNumber,
                amount: normalizedDeposit.amount,
                currency: manualPaymentCurrency,
                country: manualPaymentCountryLabel,
                operator: selectedPaymentNumber.operatorName,
                paymentType: selectedPaymentNumber.paymentLink ? "lien" : "numéro",
                paymentDestination,
                recipientName: selectedPaymentNumber.ownerName,
                paymentNumberId: selectedPaymentNumber.id,
                reference: normalizedReference || null,
                paymentMessage: normalizedPaymentMessage || null,
                createdAt: deposit.createdAt,
              }));
              telegramNotificationSent = true;
            } catch (notificationError: any) {
              telegramNotificationSent = false;
              console.error("[telegram] manual deposit notification failed:", notificationError.message);
            }
         }
       }

       res.json({
         deposit,
         ...(selectedPaymentNumber ? { telegramNotificationSent } : {}),
       });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/deposits/:id/resubmit-proof", requireAuth, async (req, res) => {
    const depositId = Number(getRouteParam(req.params.id));
    if (!Number.isSafeInteger(depositId) || depositId < 1) {
      return res.status(400).json({ message: "Dépôt invalide." });
    }

    const validation = validateDepositResubmission(req.body);
    if (!validation.valid) return res.status(400).json({ message: validation.message });

    try {
      const result = await storage.resubmitFailedDeposit(
        req.session.userId!,
        depositId,
        validation.data.description,
        validation.data.screenshot,
      );
      if (result.status === "not_found") {
        return res.status(404).json({ message: "Dépôt introuvable." });
      }
      if (result.status === "not_eligible") {
        return res.status(409).json({ message: "Ce dépôt ne peut pas être renvoyé." });
      }
      if (result.status === "already_submitted") {
        return res.status(409).json({ message: "Un justificatif a déjà été envoyé pour ce dépôt." });
      }

      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(401).json({ message: "Non authentifié." });

      let telegramNotificationSent = false;
      if (!isTelegramConfigured()) {
        console.warn("[telegram] deposit resubmission notification skipped: bot or group is not configured");
      } else {
        try {
          const country = (await storage.getCountries()).find(
            (item) => item.code.toUpperCase() === result.deposit.country.toUpperCase(),
          );
          const paymentNumber = result.source.paymentNumberId
            ? await storage.getPaymentNumber(result.source.paymentNumberId)
            : undefined;
          const currency = country?.currency || "XOF";
          const countryLabel = country
            ? `${country.name} (${country.code})`
            : result.deposit.country;
          const caption = buildDepositResubmissionNotification({
            depositId: result.deposit.id,
            originalDepositId: result.source.id,
            orderNumber: getTransactionOrderNumber("deposit", result.deposit.id),
            originalOrderNumber: getTransactionOrderNumber("deposit", result.source.id),
            originalStatus: result.source.status,
            userId: user.id,
            userName: user.fullName,
            userPhone: user.phone,
            payerName: result.source.accountName,
            amount: result.deposit.amount,
            currency,
            country: countryLabel,
            paymentMethod: result.source.paymentMethod,
            recipientName: paymentNumber?.ownerName,
            paymentDestination: paymentNumber?.paymentLink || paymentNumber?.phone || result.source.channelName,
            payerPhone: result.source.accountNumber,
            reference: result.source.reference,
            description: validation.data.description,
            submittedAt: result.deposit.createdAt,
          });
          await sendTelegramPhoto(validation.data.screenshot, caption);
          telegramNotificationSent = true;
        } catch (notificationError: any) {
          console.error("[telegram] deposit resubmission notification failed:", notificationError?.message || notificationError);
        }
      }

      return res.status(201).json({
        depositId: result.deposit.id,
        status: result.deposit.status,
        telegramNotificationSent,
      });
    } catch (error: any) {
      console.error("[deposit] resubmission failed:", error?.message || error);
      return res.status(500).json({ message: "Impossible d’enregistrer le justificatif." });
    }
  });

  app.get("/api/deposits/history", requireAuth, async (req, res) => {
    try {
      const deposits = await storage.getUserDeposits(req.session.userId!);
      const resubmittedDepositIds = new Set(
        deposits
          .map((deposit) => deposit.resubmittedFromDepositId)
          .filter((depositId): depositId is number => depositId !== null && depositId !== undefined),
      );
      res.json(deposits.map((deposit) => ({
        ...sanitizeDepositForClient(deposit),
        resubmissionSubmitted: resubmittedDepositIds.has(deposit.id),
      })));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/drimpay/operators/:country", requireAuth, async (req, res) => {
    try {
      const country = getRouteParam(req.params.country).trim().toUpperCase();
      if (!isDrimPayConfigured() || !isDrimPayWebhookConfigured()) {
        return res.status(503).json({ message: "DrimPay n'est pas configuré sur le serveur" });
      }
      const settings = await storage.getSettings();
      if (!isDrimPayCountryEnabled(settings, "Payin", country)) {
        return res.status(403).json({ message: "DrimPay n'est pas activé pour ce pays" });
      }
      const countryRecord = (await storage.getActiveCountries()).find(
        (item) => item.code.toUpperCase() === country,
      );
      if (!countryRecord) return res.status(404).json({ message: "Pays indisponible" });

      const operators = drimPayOperatorsForCountry(
        country,
        parseDrimPayOperators(countryRecord.operators),
      ).map((operator) => ({ ...operator, provider: "drimpay" as const }));
      res.json({ country, operators });
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Impossible de charger les opérateurs DrimPay" });
    }
  });

  app.post("/api/drimpay/payin", requireAuth, async (req, res) => {
    let depositId: number | undefined;
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(401).json({ message: "Non authentifié" });
      if (!isDrimPayConfigured() || !isDrimPayWebhookConfigured()) {
        return res.status(503).json({ message: "DrimPay n'est pas configuré sur le serveur" });
      }

      const settings = await storage.getSettings();
      const country = String(req.body?.country || "").trim().toUpperCase();
      if (!isDrimPayCountryEnabled(settings, "Payin", country)) {
        return res.status(403).json({ message: "Les dépôts DrimPay ne sont pas activés pour ce pays" });
      }

      const countryRecord = (await storage.getActiveCountries()).find(
        (item) => item.code.toUpperCase() === country,
      );
      if (!countryRecord) return res.status(400).json({ message: "Pays indisponible" });
      const configuredOperators = parseDrimPayOperators(countryRecord.operators);
      const operators = drimPayOperatorsForCountry(country, configuredOperators);
      const requestedOperator = String(req.body?.operator || req.body?.operatorName || "").trim();
      const operatorSlug = getDrimPayOperatorSlug(country, requestedOperator);
      const operator = operators.find((item) => item.id === operatorSlug);
      if (!operator) return res.status(400).json({ message: "Opérateur non disponible pour DrimPay dans ce pays" });

      const amount = Number(req.body?.amount);
      const minDeposit = Number.parseInt(settings.minDeposit || "3500", 10);
      if (!Number.isSafeInteger(amount) || amount <= 0) {
        return res.status(400).json({ message: "Montant invalide" });
      }
      if (amount < minDeposit) {
        return res.status(400).json({ message: `Montant minimum: ${minDeposit.toLocaleString()} FCFA` });
      }
      const phone = normalizeDrimPayPhone(String(req.body?.phone || ""), countryRecord.phonePrefix);
      const baseUrl = getPaymentWebhookBaseUrl(req);
      if (!baseUrl.startsWith("https://")) {
        return res.status(400).json({ message: "DrimPay exige une URL webhook publique en HTTPS" });
      }

      const deposit = await storage.createDeposit({
        userId: user.id,
        amount,
        accountName: user.fullName,
        accountNumber: phone,
        country,
        paymentMethod: operator.name,
        status: "processing",
      });
      depositId = deposit.id;
      const orderId = createDrimPayReference("PAYIN", deposit.id);
      await storage.updateDeposit(deposit.id, { drimpayOrderId: orderId });

      const initiated = unwrapDrimPayResponse(await drimPayInitiatePayin({
        amount,
        currency: countryRecord.currency,
        country_code: country,
        operator: operator.id,
        phone,
        order_id: orderId,
        webhook_url: `${baseUrl}/api/webhooks/drimpay`,
        description: createDrimPayDescription("PAYIN", deposit.id),
        expires_in_minutes: 5,
      }));
      const reference = typeof initiated.reference === "string" ? initiated.reference.trim() : "";
      if (!reference) {
        throw new Error("DrimPay n'a pas retourné de référence de transaction.");
      }
      await storage.updateDeposit(deposit.id, { drimpayReference: reference });
      const updated = await reconcileDrimPayDeposit(
        { ...deposit, drimpayOrderId: orderId, drimpayReference: reference },
        initiated,
      );
      const paymentUrl = getDrimPayWavePaymentUrl(country, operator.id, initiated.payment_url);
      const paymentLinkUnavailable = operator.id === "wave" && !paymentUrl;
      return res.status(202).json({
        depositId: deposit.id,
        reference,
        status: updated.status,
        paymentUrl: paymentUrl || null,
        paymentLinkUnavailable,
        message: paymentLinkUnavailable
          ? "Votre paiement est en cours de traitement. Veuillez patienter."
          : "",
      });
    } catch (error: any) {
      if (depositId && error instanceof DrimPayApiError && error.status >= 400 && error.status < 500) {
        await storage.claimDepositRejection(depositId).catch(() => undefined);
      }
      console.error("[drimpay] payin error:", error?.message || error);
      return res.status(error instanceof DrimPayApiError && error.status >= 400 && error.status < 500 ? 400 : 502)
        .json({ message: error.message || "Erreur DrimPay" });
    }
  });

  app.get("/api/deposits/:id/drimpay-status", requireAuth, async (req, res) => {
    try {
      const deposit = await storage.getDeposit(Number.parseInt(getRouteParam(req.params.id), 10));
      if (!deposit || !deposit.drimpayOrderId) {
        return res.status(404).json({ message: "Dépôt DrimPay introuvable" });
      }
      if (deposit.userId !== req.session.userId) return res.status(403).json({ message: "Accès refusé" });
      return res.json({ status: deposit.status });
    } catch (error: any) {
      console.error("[drimpay] payin status error:", error?.message || error);
      return res.status(502).json({ message: error.message || "Impossible de vérifier le dépôt DrimPay" });
    }
  });

  app.get("/api/clapay/operators/:country", requireAuth, async (req, res) => {
    try {
      const country = getRouteParam(req.params.country).trim().toUpperCase();
      if (!isClapayConfigured() || !isClapayWebhookConfigured()) {
        return res.status(503).json({ message: "Clapay n'est pas entièrement configuré sur le serveur." });
      }
      const settings = await storage.getSettings();
      if (!isClapayCountryEnabled(settings, "Payin", country)) {
        return res.status(403).json({ message: "Les paiements Clapay ne sont pas activés pour ce pays." });
      }
      const countryRecord = (await storage.getActiveCountries()).find(
        (item) => item.code.trim().toUpperCase() === country,
      );
      if (!countryRecord) return res.status(404).json({ message: "Pays indisponible." });
      await clapayGetCountryData(country);
      const providerOperators = await clapayGetOperators(country);
      const operators = filterConfiguredClapayOperators(
        parseDrimPayOperators(countryRecord.operators),
        providerOperators,
        "MERCHANT",
      );
      res.json({ country, operators: operators.map((operator) => ({ ...operator, provider: "clapay" })) });
    } catch (error: any) {
      console.error("[clapay] operator catalog error:", error?.message || error);
      res.status(502).json({ message: error.message || "Impossible de charger les opérateurs Clapay." });
    }
  });

  app.post("/api/clapay/payin", requireAuth, async (req, res) => {
    let depositId: number | undefined;
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(401).json({ message: "Non authentifié." });
      if (!isClapayConfigured() || !isClapayWebhookConfigured()) {
        return res.status(503).json({ message: "Clapay n'est pas entièrement configuré sur le serveur." });
      }
      const settings = await storage.getSettings();
      const country = String(req.body?.country || "").trim().toUpperCase();
      if (!isClapayCountryEnabled(settings, "Payin", country)) {
        return res.status(403).json({ message: "Les dépôts Clapay ne sont pas activés pour ce pays." });
      }
      const countryRecord = (await storage.getActiveCountries()).find(
        (item) => item.code.trim().toUpperCase() === country,
      );
      if (!countryRecord) return res.status(400).json({ message: "Pays indisponible." });

      const operatorId = String(req.body?.operator || "").trim().toUpperCase();
      const providerOperators = await clapayGetOperators(country);
      const configuredOperators = parseDrimPayOperators(countryRecord.operators);
      const allowedOperators = filterConfiguredClapayOperators(configuredOperators, providerOperators, "MERCHANT");
      const operator = allowedOperators.find((item) => item.id === operatorId);
      if (!operator) return res.status(400).json({ message: "Opérateur non autorisé pour ce pays." });

      const amount = Number(req.body?.amount);
      const minDeposit = Number.parseInt(settings.minDeposit || "4000", 10);
      if (!Number.isSafeInteger(amount) || amount <= 0 || amount < minDeposit) {
        return res.status(400).json({ message: `Montant minimum : ${minDeposit.toLocaleString()} FCFA.` });
      }
      const countryData = await clapayGetCountryData(country);
      const expectedPhoneLength = Number(countryData.phone_length || countryData.phoneLength || 0) || undefined;
      const phone = normalizeClapayPhone(
        String(req.body?.phone || ""),
        countryRecord.phonePrefix,
        expectedPhoneLength,
      );
      const baseUrl = getPaymentWebhookBaseUrl(req);
      if (!baseUrl.startsWith("https://")) {
        return res.status(400).json({ message: "Clapay exige des URLs publiques HTTPS pour le retour et le webhook." });
      }
      const deposit = await storage.createDeposit({
        userId: user.id,
        amount,
        accountName: user.fullName,
        accountNumber: `+${countryRecord.phonePrefix}${phone}`,
        country,
        paymentMethod: "Clapay",
        channelName: "Clapay",
        status: "processing",
      });
      depositId = deposit.id;
      const transactionId = `SCOTGOLD-PAYIN-${deposit.id}`;
      await storage.updateDeposit(deposit.id, { clapayTransactionId: transactionId });

      const nameParts = String(user.fullName || "Client").trim().split(/\s+/);
      const firstName = nameParts.shift() || "Client";
      const lastName = nameParts.join(" ") || firstName;
      const result = unwrapClapayResponse(await clapayInitiatePayment({
        transaction_id: transactionId,
        additional_infos: {
          customer_email: `customer-${user.id}@example.invalid`,
          customer_firstname: firstName,
          customer_lastname: lastName,
          customer_phone: phone,
        },
        amount,
        callback_url: `${baseUrl}/api/webhooks/clapay`,
        return_url: `${baseUrl}/deposit?clapay_return=1&depositId=${deposit.id}`,
        country_code: country,
        operators_code: [operator.id],
        method: "MERCHANT",
        tunnel: "CHECKOUTPAGE",
      }));
      const signature = String(result.signature || "").trim();
      if (!signature) {
        return res.status(502).json({
          message: "Clapay n'a pas fourni la signature de suivi. Ne relancez pas le paiement; contactez l'administration.",
          depositId: deposit.id,
          statusCheckRequired: true,
        });
      }
      if (result.transaction_id && String(result.transaction_id) !== transactionId) {
        await storage.updateDeposit(deposit.id, { clapaySignature: signature });
        return res.status(502).json({
          message: "Clapay a renvoyé une référence de transaction inattendue. Ne relancez pas le paiement.",
          depositId: deposit.id,
          statusCheckRequired: true,
        });
      }
      await storage.updateDeposit(deposit.id, {
        status: "processing",
        clapaySignature: signature,
        clapayTransactionId: transactionId,
      });
      const paymentUrl = validateClapayPaymentUrl(result.payment_url || result.payment_url_operator);
      const paymentOtp = result.payment_otp === undefined || result.payment_otp === null
        ? ""
        : String(result.payment_otp);
      return res.json({
        depositId: deposit.id,
        status: "processing",
        paymentUrl: paymentUrl || "",
        paymentLinkUnavailable: Boolean((result.payment_url || result.payment_url_operator) && !paymentUrl),
        paymentOtp,
        message: paymentOtp
          ? "Saisissez le code d'achat affiché dans l'application MyNita pour terminer le paiement."
          : paymentUrl
            ? "Ouvrez la page sécurisée Clapay pour confirmer votre paiement."
            : "Le paiement a été créé. Votre statut sera vérifié automatiquement.",
      });
    } catch (error: any) {
      if (depositId && error?.providerRejected) {
        await storage.claimDepositRejection(depositId).catch(() => undefined);
      }
      console.error("[clapay] payin error:", error?.message || error);
      return res.status(error?.providerRejected ? 400 : 502).json({
        message: error.message || "Impossible d'initialiser le dépôt Clapay.",
        ...(depositId && !error?.providerRejected ? { depositId, statusCheckRequired: true } : {}),
      });
    }
  });

  app.post("/api/deposits/:id/clapay-status", requireAuth, async (req, res) => {
    try {
      const deposit = await storage.getDeposit(Number.parseInt(getRouteParam(req.params.id), 10));
      if (!deposit || !deposit.clapayTransactionId) {
        return res.status(404).json({ message: "Dépôt Clapay introuvable." });
      }
      if (deposit.userId !== req.session.userId) return res.status(403).json({ message: "Accès refusé." });
      if (!deposit.clapaySignature || ["approved", "rejected"].includes(deposit.status)) {
        return res.json({ status: deposit.status });
      }
      const attempt = await storage.incrementClapayStatusCheckCount(deposit.id);
      if (attempt > CLAPAY_MAX_USER_STATUS_CHECKS) {
        return res.json({ status: deposit.status, checkLimitReached: true });
      }
      try {
        const response = await clapayCheckStatus(deposit.clapaySignature);
        const updated = await reconcileClapayDeposit(deposit, response);
        const status = updated?.status || deposit.status;
        return res.json({
          status,
          checkLimitReached: status === "processing" && attempt >= CLAPAY_MAX_USER_STATUS_CHECKS,
        });
      } catch (error: any) {
        console.warn("[clapay] user status query unavailable:", error?.message || error);
        return res.json({
          status: deposit.status,
          checkUnavailable: true,
          checkLimitReached: attempt >= CLAPAY_MAX_USER_STATUS_CHECKS,
        });
      }
    } catch (error: any) {
      console.error("[clapay] user status error:", error?.message || error);
      res.status(500).json({ message: "Impossible de vérifier ce dépôt." });
    }
  });

  app.post("/api/webhooks/clapay", async (req, res) => {
    try {
      if (!isClapayWebhookConfigured()) {
        return res.status(503).json({ message: "Secrets webhook Clapay non configurés." });
      }
      const { secret, uniqueKey } = getClapayWebhookSecrets();
      const payload = req.body && typeof req.body === "object" && !Array.isArray(req.body)
        ? req.body as Record<string, any>
        : {};
      if (!verifyClapayWebhookSignature(payload, req.get("Nowallet-Signature"), secret, uniqueKey)) {
        return res.status(401).json({ message: "Signature de webhook invalide." });
      }
      const data = payload.data && typeof payload.data === "object"
        ? payload.data as Record<string, any>
        : payload;
      const transactionId = String(data.transaction_id || "").trim();
      const callbackSignature = String(data.signature || "").trim();
      let deposit = transactionId
        ? await storage.getDepositByClapayTransactionId(transactionId)
        : undefined;
      let withdrawal = transactionId
        ? await storage.getWithdrawalByClapayTransactionId(transactionId)
        : undefined;
      if (!deposit && callbackSignature) deposit = await storage.getDepositByClapaySignature(callbackSignature);
      if (!withdrawal && callbackSignature) withdrawal = await storage.getWithdrawalByClapaySignature(callbackSignature);
      if (!deposit && !withdrawal) return res.json({ received: true });
      if (deposit && withdrawal) {
        return res.status(409).json({ message: "Référence Clapay ambiguë." });
      }

      const storedSignature = deposit?.clapaySignature || withdrawal?.clapaySignature;
      if (!storedSignature) return res.json({ received: true });
      if (callbackSignature && callbackSignature !== storedSignature) {
        return res.status(401).json({ message: "La signature de transaction ne correspond pas." });
      }
      if (deposit && ["approved", "rejected"].includes(deposit.status)) return res.json({ received: true });
      if (withdrawal && ["approved", "rejected"].includes(withdrawal.status)) return res.json({ received: true });

      const verified = await clapayCheckStatus(storedSignature);
      if (deposit) await reconcileClapayDeposit(deposit, verified);
      if (withdrawal) await reconcileClapayWithdrawal(withdrawal, verified);
      return res.json({ received: true });
    } catch (error: any) {
      console.error("[clapay webhook] processing error:", error?.message || error);
      return res.status(502).json({ message: "La notification Clapay n'a pas pu être vérifiée." });
    }
  });

  // ── AshtechPay Direct API ───────────────────────────────────────────────────
  app.get("/api/ashtechpay/countries", requireAuth, async (_req, res) => {
    try {
      if (!isAshtechConfigured()) {
        return res.status(503).json({ message: "AshtechPay non configuré" });
      }
      res.json(await ashtechGetCountries());
    } catch (error: any) {
      console.error("[ashtechpay] countries error:", error);
      res.status(502).json({ message: error.message || "Impossible de charger les pays AshtechPay" });
    }
  });

  app.post("/api/ashtechpay/collect", requireAuth, async (req, res) => {
    try {
      const { amount, country, operator, phone, otp, depositId, reference: requestedReference } = req.body;
      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(401).json({ message: "Non authentifié" });

      const settings = await storage.getSettings();
      if (settings.ashtechEnabled !== "true") {
        return res.status(400).json({ message: "AshtechPay non activé" });
      }
      const numericAmount = Number(amount);
      const minDeposit = parseInt(settings.minDeposit || "3000");
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return res.status(400).json({ message: "Montant invalide" });
      }
      const existingDeposit = depositId ? await storage.getDeposit(Number(depositId)) : undefined;
      if (existingDeposit && existingDeposit.userId !== user.id) {
        return res.status(403).json({ message: "Accès refusé" });
      }
      if (existingDeposit?.status === "approved") {
        return res.status(409).json({ message: "Ce dépôt est déjà confirmé" });
      }
      if (existingDeposit?.status === "rejected") {
        return res.status(409).json({ message: "Ce dépôt a déjà été refusé" });
      }
      if (numericAmount < minDeposit) {
        return res.status(400).json({ message: `Montant minimum: ${minDeposit.toLocaleString()} FCFA` });
      }
      if (!country || !operator || !phone) {
        return res.status(400).json({ message: "Pays, opérateur et numéro requis" });
      }

      const ashtechCountries = await ashtechGetCountries();
      const countryCode = String(country).trim().toUpperCase();
      const catalogCountry = ashtechCountries.find(
        (entry) => entry.code.toUpperCase() === countryCode,
      );
      if (!catalogCountry) {
        return res.status(400).json({ message: "Pays non pris en charge par AshtechPay" });
      }

      const requestedOperator = String(operator).trim();
      const operatorIsActive = catalogCountry.operators.some((entry) => {
        const operatorValue = typeof entry === "string"
          ? entry
          : entry.code || entry.id || entry.name || "";
        return operatorValue.trim().toLowerCase() === requestedOperator.toLowerCase();
      });
      if (!operatorIsActive) {
        return res.status(400).json({ message: "Opérateur non disponible pour ce pays" });
      }

      const generatedReference = `paget-studio-${Date.now()}-${user.id}`;
      const requestedAshtechReference = typeof requestedReference === "string"
        ? requestedReference.trim()
        : "";
      // AshtechPay requires the exact reference returned by an
      // `otp_required` response on the retry request. Preserve the reference
      // already stored on a deposit before generating a new one.
      const reference = existingDeposit?.ashtechReference?.trim()
        || requestedAshtechReference
        || generatedReference;
      const notifyBaseUrl = getPaymentWebhookBaseUrl(req);
      if (!/^https:\/\//i.test(notifyBaseUrl)) {
        return res.status(400).json({
          message: "AshtechPay exige une URL webhook publique en HTTPS",
        });
      }
      const result = await ashtechCollect({
        amount: numericAmount,
        currency: catalogCountry.currency,
        phone: String(phone).trim(),
        operator: requestedOperator,
        countryCode,
        reference,
        notifyUrl: `${notifyBaseUrl}/api/webhooks/ashtechpay`,
        ...(otp ? { otp: String(otp).trim() } : {}),
      });

      const mappedStatus = mapAshtechStatus(result.status);
      const deposit = existingDeposit
        ? await storage.updateDeposit(existingDeposit.id, {
            // Keep successful responses claimable by the idempotent approval
            // gate below before crediting the wallet.
            status: mappedStatus === "pending" ? "pending" : "processing",
            ashtechTransactionId: result.transaction_id || existingDeposit.ashtechTransactionId,
            ashtechReference: reference,
          })
        : await storage.createDeposit({
            userId: user.id,
            amount: numericAmount,
            accountName: user.fullName,
            accountNumber: String(phone).trim(),
            country: String(country).trim().toUpperCase(),
            paymentMethod: String(operator).trim(),
            status: mappedStatus === "pending" ? "pending" : "processing",
            ashtechTransactionId: result.transaction_id,
            ashtechReference: reference,
          });

      if (mappedStatus === "approved") {
        await creditApprovedDeposit(deposit.id);
      } else if (mappedStatus === "rejected") {
        await storage.claimDepositRejection(deposit.id);
      }

      res.status(202).json({
        depositId: deposit.id,
        transactionId: result.transaction_id,
        reference,
        status: mappedStatus,
        requiresOtp: Boolean(result.ussd_code || result.message?.toLowerCase().includes("otp")),
        ussdCode: result.ussd_code || null,
        waveUrl: result.wave_url || null,
        flow: result.flow || null,
        message: result.message || null,
      });
    } catch (error: any) {
      if (error instanceof AshtechApiError && error.status === 400 && error.data?.error === "otp_required") {
        const {
          amount: requestedAmount,
          country: requestCountry,
          operator: requestOperator,
          phone: requestPhone,
           depositId: requestDepositId,
        } = req.body;
        const otpUser = await storage.getUser(req.session.userId!);
        if (!otpUser) return res.status(401).json({ message: "Non authentifié" });
        const otpAmount = Number(requestedAmount);
        const otpExistingDeposit = requestDepositId
          ? await storage.getDeposit(Number(requestDepositId))
          : undefined;
        if (otpExistingDeposit && otpExistingDeposit.userId !== otpUser.id) {
          return res.status(403).json({ message: "Accès refusé" });
        }
        const otpReference = String(error.data.reference || "").trim();
        if (!otpReference) {
          return res.status(400).json({ message: error.message || "Référence OTP AshtechPay manquante" });
        }

        const otpUssdCode = error.data.ussd_code
          || (requestCountry === "BF" && /orange/i.test(String(requestOperator)) ? `*144*4*6*${otpAmount}#` : null)
          || (requestCountry === "CI" && /orange/i.test(String(requestOperator)) ? "#144*82#" : null);
        const otpDeposit = otpExistingDeposit
          ? await storage.updateDeposit(otpExistingDeposit.id, { status: "pending", ashtechReference: otpReference })
          : await storage.createDeposit({
              userId: otpUser.id,
              amount: otpAmount,
              accountName: otpUser.fullName,
              accountNumber: String(requestPhone).trim(),
              country: String(requestCountry).trim().toUpperCase(),
              paymentMethod: String(requestOperator).trim(),
              status: "pending",
              ashtechReference: otpReference,
            });

        return res.status(400).json({
          error: "otp_required",
          message: error.message,
          depositId: otpDeposit.id,
          reference: otpReference,
          requiresOtp: true,
          ussdCode: otpUssdCode,
        });
      }
      const message = error.message || "Erreur AshtechPay";
      console.error("[ashtechpay] collect error:", message);
      res.status(400).json({ message });
    }
  });

  app.get("/api/deposits/:id/ashtechpay-status", requireAuth, async (req, res) => {
    try {
      const deposit = await storage.getDeposit(parseInt(getRouteParam(req.params.id)));
      if (!deposit) return res.status(404).json({ message: "Dépôt non trouvé" });
      if (deposit.userId !== req.session.userId) return res.status(403).json({ message: "Accès refusé" });
      if (deposit.status === "approved" || deposit.status === "rejected") {
        return res.json({ status: deposit.status });
      }
      if (!deposit.ashtechTransactionId) return res.json({ status: deposit.status });

      const result = await ashtechGetTransaction(deposit.ashtechTransactionId);
      const newStatus = mapAshtechStatus(result.status);
      if (newStatus !== "pending" && newStatus !== deposit.status) {
        if (newStatus === "approved") {
          await creditApprovedDeposit(deposit.id, "Dépôt AshtechPay");
        } else {
          await storage.claimDepositRejection(deposit.id);
        }
      }
      const finalDeposit = await storage.getDeposit(deposit.id);
      res.json({ status: finalDeposit?.status || newStatus, rawStatus: result.status });
    } catch (error: any) {
      console.error("[ashtechpay] status error:", error);
      res.status(502).json({ message: error.message || "Erreur de vérification AshtechPay" });
    }
  });

  // ── SendavaPay routes ──────────────────────────────────────────────────────

  // Proxy: operators for a given country (public SendavaPay endpoint)
  app.get("/api/sendavapay/operators/:country", requireAuth, async (req, res) => {
    try {
      const svCountry = toSendavapayCountry(getRouteParam(req.params.country));
      const r = await fetch(
        `https://sendavapay.com/api/sdk/v1/operators/${svCountry}`
      );
      const data = await r.json();
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  });

  // Create payment (server-side, stores deposit record)
  app.post("/api/sendavapay/create", requireAuth, async (req, res) => {
    try {
      const { amount, country, operatorId, operatorName, payerPhone } = req.body;
      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(401).json({ message: "Non authentifié" });

      const settings = await storage.getSettings();
      if (settings.sendavapayEnabled !== "true") {
        return res.status(400).json({ message: "SendavaPay non activé" });
      }
      const minDeposit = parseInt(settings.minDeposit || "3000");
      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return res.status(400).json({ message: "Montant invalide" });
      }
      if (numericAmount < minDeposit) {
        return res.status(400).json({ message: `Montant minimum: ${minDeposit.toLocaleString()} FCFA` });
      }
      if (!payerPhone || !payerPhone.trim()) {
        return res.status(400).json({ message: "Le numéro Mobile Money est requis" });
      }

      const svCountry = toSendavapayCountry(country);
      const currency = sendavapayGetCurrency(country);
      const externalRef = `DEP-${Date.now()}-${user.id}`;
      // Only use the number explicitly entered for this deposit; never reuse the profile phone.
      const customerPhone = sendavapayFormatPhone(payerPhone.trim(), country);
      const devDomain = process.env.REPLIT_DEV_DOMAIN;
      const baseUrl = devDomain ? `https://${devDomain}` : "https://sybotx.replit.app";
      const webhookUrl = `${baseUrl}/api/webhooks/sendavapay`;

      const result = await sendavapayCreate({
         amount: numericAmount,
        currency,
        description: `Dépôt #${externalRef}`,
        customerName: user.fullName,
        customerPhone,
        customerEmail: `user${user.id}@sybotx.app`,
        payerCountry: svCountry,
        webhookUrl,
        externalReference: externalRef,
      });

      if (!result.success || !result.data) {
        return res.status(400).json({
          message: result.error || "Erreur SendavaPay",
        });
      }

      const deposit = await storage.createDeposit({
        userId: user.id,
        amount,
        accountName: user.fullName,
        accountNumber: customerPhone,
        country,
        paymentMethod: operatorName || "SendavaPay",
        status: "processing",
        sendavapayReference: result.data.reference,
        sendavapayToken: result.data.paymentToken,
      });

      res.json({
        depositId: deposit.id,
        paymentToken: result.data.paymentToken,
        reference: result.data.reference,
        expiresAt: result.data.expiresAt,
      });
    } catch (error: any) {
      console.error("[sendavapay] create error:", error);
      res.status(500).json({ message: error.message || "Erreur serveur" });
    }
  });

  // Initiate payment (proxy, calls CORS endpoint on behalf of authenticated user)
  app.post("/api/sendavapay/initiate", requireAuth, async (req, res) => {
    try {
      const { paymentToken, payerCountry, operatorId, depositId, payerPhone } = req.body;
      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(401).json({ message: "Non authentifié" });
      const numericDepositId = Number(depositId);
      if (
        !Number.isSafeInteger(numericDepositId) ||
        numericDepositId <= 0 ||
        typeof paymentToken !== "string" ||
        !paymentToken
      ) {
        return res.status(400).json({ message: "Dépôt ou jeton de paiement invalide." });
      }
      const deposit = await storage.getDeposit(numericDepositId);
      if (!deposit || deposit.userId !== user.id) {
        return res.status(404).json({ message: "Dépôt introuvable." });
      }
      if (deposit.sendavapayToken !== paymentToken) {
        return res.status(403).json({ message: "Ce jeton ne correspond pas au dépôt." });
      }
      if (deposit.status === "approved" || deposit.status === "rejected") {
        return res.status(409).json({ message: "Ce dépôt a déjà été traité." });
      }
      if (!payerPhone || !payerPhone.trim()) {
        return res.status(400).json({ message: "Le numéro Mobile Money est requis" });
      }

      const svCountry = toSendavapayCountry(payerCountry);
      const customerPhone = sendavapayFormatPhone(payerPhone.trim(), payerCountry);

      const result = await sendavapayInitiate({
        paymentToken,
        payerName: user.fullName,
        payerPhone: customerPhone,
        payerCountry: svCountry,
        operatorId,
      });

      if (result.success) {
        await storage.updateDeposit(deposit.id, { status: "processing" });
      }
      const otpFlows = { ...(req.session.sendavapayOtpFlows || {}) };
      if (result.success && result.requiresOtp && result.otpToken) {
        otpFlows[String(deposit.id)] = result.otpToken;
      } else {
        delete otpFlows[String(deposit.id)];
      }
      req.session.sendavapayOtpFlows = otpFlows;

      res.json(result);
    } catch (error: any) {
      console.error("[sendavapay] initiate error:", error);
      res.status(500).json({ message: error.message || "Erreur serveur" });
    }
  });

  // Submit OTP — CLIENT (CORS) endpoint, no SDK key
  app.post("/api/sendavapay/submit-otp", requireAuth, async (req, res) => {
    try {
      const { otpToken, otp, depositId } = req.body;
      const numericDepositId = Number(depositId);
      if (
        !Number.isSafeInteger(numericDepositId) ||
        numericDepositId <= 0 ||
        typeof otpToken !== "string" ||
        !otpToken ||
        typeof otp !== "string" ||
        !otp
      ) {
        return res.status(400).json({ message: "Dépôt, jeton OTP et code requis." });
      }
      if (req.session.sendavapayOtpFlows?.[String(numericDepositId)] !== otpToken) {
        return res.status(403).json({ message: "Ce jeton OTP n’est pas associé à votre session." });
      }
      const deposit = await storage.getDeposit(numericDepositId);
      if (
        !deposit ||
        deposit.userId !== req.session.userId ||
        deposit.status === "approved" ||
        deposit.status === "rejected"
      ) {
        return res.status(404).json({ message: "Dépôt introuvable ou déjà traité." });
      }
      const result = await sendavapaySubmitOtp({ otpToken, otp });
      if (result.success) {
        const otpFlows = { ...(req.session.sendavapayOtpFlows || {}) };
        delete otpFlows[String(numericDepositId)];
        req.session.sendavapayOtpFlows = otpFlows;
      }
      res.json(result);
    } catch (error: any) {
      console.error("[sendavapay] submit-otp error:", error);
      res.status(500).json({ message: error.message || "Erreur serveur" });
    }
  });

  // Retry a failed payment — CLIENT (CORS) endpoint, no SDK key
  app.post("/api/sendavapay/retry", requireAuth, async (req, res) => {
    try {
      const { paymentToken, depositId } = req.body;
      const numericDepositId = Number(depositId);
      if (
        !Number.isSafeInteger(numericDepositId) ||
        numericDepositId <= 0 ||
        typeof paymentToken !== "string" ||
        !paymentToken
      ) {
        return res.status(400).json({ message: "Dépôt et jeton de paiement requis." });
      }
      const deposit = await storage.getDeposit(numericDepositId);
      if (!deposit || deposit.userId !== req.session.userId) {
        return res.status(404).json({ message: "Dépôt introuvable." });
      }
      if (deposit.sendavapayToken !== paymentToken) {
        return res.status(403).json({ message: "Ce jeton ne correspond pas au dépôt." });
      }
      if (deposit.status === "approved" || (deposit.status === "rejected" && deposit.processedBy !== null)) {
        return res.status(409).json({ message: "Ce dépôt ne peut pas être relancé." });
      }
      const result = await sendavapayRetry(paymentToken);
      if (result.success) {
        const reopened = await storage.reopenSendavapayDepositForRetry(
          deposit.id,
          req.session.userId!,
          paymentToken,
        );
        if (!reopened) {
          return res.status(409).json({ message: "Le dépôt a déjà été traité." });
        }
      }
      res.json(result);
    } catch (error: any) {
      console.error("[sendavapay] retry error:", error);
      res.status(500).json({ message: error.message || "Erreur serveur" });
    }
  });

  // Poll payment status using GET /payment-status/:reference (lighter than verify-payment)
  app.get("/api/deposits/:id/sendavapay-status", requireAuth, async (req, res) => {
    try {
      const depositId = parseInt(getRouteParam(req.params.id));
      const deposit = await storage.getDeposit(depositId);
      if (!deposit) return res.status(404).json({ message: "Dépôt non trouvé" });
      if (deposit.userId !== req.session.userId) return res.status(403).json({ message: "Accès refusé" });

      if (deposit.status === "approved" || deposit.status === "rejected") {
        return res.json({ status: deposit.status });
      }

      if (!deposit.sendavapayReference) {
        return res.json({ status: deposit.status });
      }

      // Use lightweight GET payment-status endpoint for polling
      const statusRes = await fetch(
        `${process.env.SENDAVAPAY_API_BASE || "https://sendavapay.com/api/sdk/v1"}/payment-status/${deposit.sendavapayReference}`,
        { headers: { Authorization: `Bearer ${process.env.SENDAVAPAY_API_KEY || ""}` } }
      );
      const statusData = await statusRes.json() as { success: boolean; data?: { status: string } };

      if (!statusData.success || !statusData.data) {
        return res.json({ status: deposit.status });
      }

      const newStatus = mapSendavapayStatus(statusData.data.status);
      if (newStatus !== "pending" && newStatus !== deposit.status) {
        if (newStatus === "approved") {
          await creditApprovedDeposit(depositId);
        } else {
          await storage.claimDepositRejection(depositId);
        }
      }

      res.json({ status: newStatus || deposit.status, rawStatus: statusData.data.status });
    } catch (error: any) {
      console.error("[sendavapay] status check error:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/webhooks/drimpay", async (req, res) => {
    try {
      if (!isDrimPayWebhookConfigured()) {
        return res.status(503).json({ message: "Webhook DrimPay non configuré" });
      }
      const rawBody = (req as any).rawBody as Buffer | undefined;
      const signature = String(req.headers["x-drimpay-signature"] || "");
      const timestamp = String(req.headers["x-drimpay-timestamp"] || "");
      const secret = getDrimPayWebhookSecret();
      if (!verifyDrimPayWebhookSignature(rawBody, signature, secret, timestamp || undefined)) {
        return res.status(401).json({ message: "Signature DrimPay invalide" });
      }

      const rawPayload = req.body && typeof req.body === "object"
        ? req.body as Record<string, any>
        : {};
      const payload = unwrapDrimPayResponse(rawPayload);
      const event = String(
        payload.event || req.headers["x-drimpay-event"] || "",
      ).trim().toLowerCase();
      const callbackStatus = String(payload.status || event.split(".")[1] || "").trim().toLowerCase();
      if (!event.startsWith("payin.") && !event.startsWith("payout.")) {
        return res.status(400).json({ message: "Événement DrimPay inconnu" });
      }

      if (event.startsWith("payout.")) {
        const providerReference = String(payload.reference || "").trim();
        const externalReference = String(payload.external_ref || payload.order_id || "").trim();
        if (!providerReference && !externalReference) {
          return res.status(400).json({ message: "Référence de retrait DrimPay manquante" });
        }
        const withdrawal = (
          providerReference
            ? await storage.getWithdrawalByDrimPayReference(providerReference)
            : undefined
        ) || await storage.getWithdrawalByDrimPayReference(externalReference);
        if (!withdrawal) return res.status(200).json({ received: true });
        await reconcileDrimPayPayout(withdrawal, { ...payload, status: callbackStatus });
        return res.status(200).json({ received: true });
      }

      const providerReference = String(payload.reference || "").trim();
      const orderId = String(payload.order_id || payload.external_ref || "").trim();
      if (!providerReference && !orderId) {
        return res.status(400).json({ message: "Référence de dépôt DrimPay manquante" });
      }
      const deposit = (
        providerReference
          ? await storage.getDepositByDrimPayReference(providerReference)
          : undefined
      ) || (
        orderId
          ? await storage.getDepositByDrimPayOrderId(orderId)
          : undefined
      );
      if (!deposit) return res.status(200).json({ received: true });
      await reconcileDrimPayDeposit(deposit, { ...payload, status: callbackStatus });
      return res.status(200).json({ received: true });
    } catch (error: any) {
      console.error("[drimpay webhook] processing error:", error?.message || error);
      return res.status(400).json({ message: error.message || "Webhook DrimPay invalide" });
    }
  });

  // AshtechPay Direct API webhook (HMAC-SHA256 verified).
  app.post("/api/webhooks/ashtechpay", async (req, res) => {
    try {
      if (!isAshtechConfigured()) {
        return res.status(503).json({ message: "AshtechPay non configuré" });
      }

      const settings = await storage.getSettings();
      const webhookSecret =
        process.env.ASHTECHPAY_WEBHOOK_SECRET ||
        process.env.ASHTECH_WEBHOOK_SECRET ||
        settings.ashtechWebhookSecret ||
        "";
      if (!webhookSecret) {
        console.error("[ashtechpay webhook] Webhook secret non configuré");
        return res.status(503).json({ message: "Webhook AshtechPay non configuré" });
      }

      const rawBody = (req as any).rawBody as Buffer | undefined;
      const timestamp = String(req.headers["x-ashtech-timestamp"] || "");
      const signature = String(req.headers["x-ashtech-signature"] || "");
      const timestampSeconds = Number(timestamp);
      const timestampIsFresh =
        Number.isFinite(timestampSeconds) &&
        Math.abs(Math.floor(Date.now() / 1000) - timestampSeconds) <= 5 * 60;
      if (
        !rawBody ||
        !timestampIsFresh ||
        !verifyAshtechWebhookSignature(rawBody, timestamp, signature, webhookSecret)
      ) {
        console.warn("[ashtechpay webhook] Signature invalide ou horodatage expiré");
        return res.status(401).json({ message: "Signature invalide" });
      }

      const payload = req.body || {};
      const reference = String(payload.reference || payload.data?.reference || "").trim();
      const transactionId = String(
        payload.transaction_id || payload.transactionId || payload.data?.transaction_id || payload.data?.transactionId || "",
      ).trim();
      const event = String(payload.event || "").toLowerCase();
      const rawStatus = String(payload.status || payload.data?.status || "").toLowerCase();

      // Acknowledge only after authenticating the delivery. Deposit approval,
      // balance credit, and any weekday bonus are committed idempotently.
      res.status(200).json({ received: true });

      let deposit = transactionId
        ? await storage.getDepositByAshtechTransactionId(transactionId)
        : undefined;
      if (!deposit && reference) {
        deposit = await storage.getDepositByAshtechReference(reference);
      }
      if (!deposit || deposit.status === "approved" || deposit.status === "rejected") return;

      if (event === "payment.failed" || ["failed", "expired", "cancelled", "canceled", "rejected"].includes(rawStatus)) {
        await storage.claimDepositRejection(deposit.id);
        return;
      }

      if (!deposit.ashtechTransactionId) return;
      const verified = await ashtechGetTransaction(deposit.ashtechTransactionId);
      const verifiedStatus = mapAshtechStatus(verified.status);
      if (verifiedStatus === "approved") {
        await creditApprovedDeposit(deposit.id, "Dépôt AshtechPay");
      } else if (verifiedStatus === "rejected") {
        await storage.claimDepositRejection(deposit.id);
      }
    } catch (error: any) {
      console.error("[ashtechpay webhook] verification error:", error);
      // The delivery was authenticated and already acknowledged. Reconciliation
      // will retry the provider status check independently.
    }
  });

  app.post(
    "/api/webhooks/sendavapay",
    async (req, res) => {
      try {
        const settings = await storage.getSettings();
        // Prefer the deployment secret; keep the admin setting as a
        // backwards-compatible fallback for existing installations.
        const secret = process.env.SENDAVAPAY_WEBHOOK_SECRET || settings.sendavapayWebhookSecret || "";
        if (!secret) {
          console.error("[sendavapay webhook] Webhook secret not configured");
          return res.status(503).json({ message: "Webhook secret non configuré" });
        }
        const sig = req.headers["x-sendavapay-signature"] as string || "";
        // req.rawBody is captured by the global express.json verify callback
        const rawBuf = (req as any).rawBody as Buffer | undefined;
        if (!rawBuf || !sendavapayVerifySignature(rawBuf, sig, secret)) {
          console.warn("[sendavapay webhook] Invalid signature");
          return res.status(401).json({ message: "Invalid signature" });
        }

        const payload = req.body;
        const { event, reference, status } = payload;

        if (!reference) return res.json({ received: true });

        // Find deposit by sendavapay reference
        const deposit = await storage.getDepositBySendavapayReference(reference);
        if (!deposit) {
          console.warn(`[sendavapay webhook] No deposit found for reference ${reference}`);
          return res.json({ received: true });
        }

        if (deposit.status === "approved" || deposit.status === "rejected") {
          return res.json({ received: true }); // already processed
        }

        if (event === "payment.completed" || status === "completed") {
          await creditApprovedDeposit(deposit.id, "Dépôt SendavaPay");
        } else if (event === "payment.failed" || event === "payment.expired" || status === "failed" || status === "cancelled") {
          await storage.claimDepositRejection(deposit.id);
        }

        res.json({ received: true });
      } catch (error: any) {
        console.error("[sendavapay webhook] error:", error);
        res.status(500).json({ message: error.message });
      }
    }
  );

  // ── WestPay: payment callback (redirect after user pays on WestPay page) ────
  app.get("/api/westpay/callback", async (req, res) => {
    try {
      const { depositId, status, ref } = req.query as Record<string, string>;
      const baseUrl = `${req.protocol}://${req.get("host")}`;
      if (!depositId) return res.redirect(`${baseUrl}/deposit?wp_status=error`);
      const deposit = await storage.getDeposit(parseInt(depositId));
      if (!deposit) return res.redirect(`${baseUrl}/deposit?wp_status=error`);
      // Persist the WestPay transaction reference; webhook will approve
      if (ref && (deposit.status === "pending" || deposit.status === "processing")) {
        await storage.updateDeposit(deposit.id, { westpayReference: ref });
      }
      const wpStatus = status === "success" ? "success" : "pending";
      res.redirect(`${baseUrl}/deposit?wp_status=${wpStatus}&wp_depositId=${depositId}`);
    } catch (err: any) {
      console.error("[westpay callback] error:", err);
      const baseUrl = `${req.protocol}://${req.get("host")}`;
      res.redirect(`${baseUrl}/deposit?wp_status=error`);
    }
  });

  // ── WestPay webhook (HMAC-SHA256 via X-RobotPay-Signature) ──────────────────
  app.post(
    "/api/webhooks/westpay",
    async (req, res) => {
      try {
        const settings = await storage.getSettings();
        const secret = process.env.WESTPAY_WEBHOOK_SECRET || settings.westpayWebhookSecret || "";
        if (!secret) {
          console.error("[westpay webhook] Webhook secret not configured");
          return res.status(503).json({ message: "Webhook secret non configuré" });
        }
        const sig = (req.headers["x-robotpay-signature"] as string) || "";
        // req.rawBody is captured by the global express.json verify callback
        const rawBuf = (req as any).rawBody as Buffer | undefined;
        if (!rawBuf || !westpayVerifySignature(rawBuf, sig, secret)) {
          console.warn("[westpay webhook] Signature invalide");
          return res.status(401).json({ message: "Signature invalide" });
        }
        const payload = req.body;
        const { event, txId, status } = payload;
        const transactionReference =
          txId || payload.transactionId || payload.reference || payload.ref;
        if (!transactionReference) return res.json({ received: true });
        const deposit = await storage.getDepositByWestpayReference(transactionReference);
        if (!deposit) {
          console.warn(`[westpay webhook] Aucun dépôt pour référence: ${transactionReference}`);
          return res.json({ received: true });
        }
        if (deposit.status === "approved" || deposit.status === "rejected") {
          return res.json({ received: true });
        }
        if (event === "payment.confirmed" || status === "confirmed") {
          await creditApprovedDeposit(deposit.id, "Dépôt WestPay");
        } else if (
          event === "payment.failed" ||
          event === "payment.expired" ||
          status === "failed" ||
          status === "expired" ||
          status === "cancelled"
        ) {
          await storage.claimDepositRejection(deposit.id);
        }
        res.json({ received: true });
      } catch (err: any) {
        console.error("[westpay webhook] error:", err);
        res.status(500).json({ message: err.message });
      }
    }
  );

  // PPayPros returns the customer to the app, but only the signed notify callback
  // can approve a deposit.
  app.get("/api/ppaypros/return", (req, res) => {
    const depositId = Number(req.query.depositId);
    const suffix = Number.isSafeInteger(depositId) && depositId > 0
      ? `&ppaypros_depositId=${depositId}`
      : "";
    res.redirect(`${getPublicBaseUrl(req)}/deposit?ppaypros_status=returned${suffix}`);
  });

  app.post("/api/webhooks/ppaypros/payin", async (req, res) => {
    try {
      const payload = ppayProsCallbackPayload(req);
      const merchantOrderNo = String(payload.mchOrderNo || "");
      const depositId = parsePpayProsMerchantOrderNo("payin", merchantOrderNo);
      if (!depositId) return res.status(400).type("text/plain").send("invalid order");

      const deposit = await storage.getDeposit(depositId);
      if (
        !deposit ||
        deposit.paymentMethod !== "PPayPros" ||
        !PPAYPROS_COUNTRY_CODES.includes(deposit.country.toUpperCase() as typeof PPAYPROS_COUNTRY_CODES[number]) ||
        deposit.omnipayReference !== merchantOrderNo
      ) {
        return res.status(404).type("text/plain").send("deposit not found");
      }

      const credentials = getPpayProsCredentials(deposit.country);
      if (
        payload.mchNo !== credentials.merchantNo ||
        payload.appId !== credentials.appId ||
        !verifyPpayProsSignature(payload, payload.sign, credentials.privateKey)
      ) {
        return res.status(401).type("text/plain").send("invalid signature");
      }

      if (Number(payload.amount) !== toPpayProsAmount(deposit.amount)) {
        return res.status(400).type("text/plain").send("amount mismatch");
      }
      if (deposit.status === "approved" || deposit.status === "rejected") {
        return res.type("text/plain").send("success");
      }

      const state = Number(payload.state);
      if (state === 2) {
        await creditApprovedDeposit(deposit.id, "Dépôt PPayPros");
      } else if (state === 3) {
        await storage.claimDepositRejection(deposit.id);
      }
      return res.type("text/plain").send("success");
    } catch (error: any) {
      console.error("[ppaypros] payin callback error:", error.message);
      return res.status(500).type("text/plain").send("failed");
    }
  });

  app.post("/api/webhooks/ppaypros/payout", async (req, res) => {
    try {
      const payload = ppayProsCallbackPayload(req);
      const merchantOrderNo = String(payload.mchOrderNo || "");
      const withdrawalId = parsePpayProsMerchantOrderNo("payout", merchantOrderNo);
      if (!withdrawalId) return res.status(400).type("text/plain").send("invalid order");

      const withdrawal = await storage.getWithdrawal(withdrawalId);
      if (
        !withdrawal ||
        !PPAYPROS_COUNTRY_CODES.includes(withdrawal.country.toUpperCase() as typeof PPAYPROS_COUNTRY_CODES[number]) ||
        withdrawal.omnipayReference !== merchantOrderNo
      ) {
        return res.status(404).type("text/plain").send("withdrawal not found");
      }

      const credentials = getPpayProsCredentials(withdrawal.country);
      if (
        payload.mchNo !== credentials.merchantNo ||
        payload.appId !== credentials.appId ||
        !verifyPpayProsSignature(payload, payload.sign, credentials.privateKey)
      ) {
        return res.status(401).type("text/plain").send("invalid signature");
      }

      if (Number(payload.amount) !== toPpayProsAmount(withdrawal.netAmount)) {
        return res.status(400).type("text/plain").send("amount mismatch");
      }

      await reconcilePpayProsPayout(
        withdrawal,
        merchantOrderNo,
        payload.state,
        payload.transferId ? String(payload.transferId) : undefined,
      );
      return res.type("text/plain").send("success");
    } catch (error: any) {
      console.error("[ppaypros] payout callback error:", error.message);
      return res.status(500).type("text/plain").send("failed");
    }
  });

  // ── InPay webhooks (POST application/x-www-form-urlencoded, MD5 signature) ──
  app.post("/api/webhooks/inpay", async (req, res) => {
    try {
      const settings = await storage.getSettings();
      const payload = (req.body || {}) as Record<string, unknown>;
      const account = inpayFindVerifiedAccount(payload, settings);
      if (!account) {
        console.warn("[inpay webhook] Signature invalide ou merchant inconnu");
        return res.status(401).send("fail");
      }

      const outTradeNo = String(payload.out_trade_no || "");
      if (!outTradeNo) return res.send("success");

      // Both callback formats can contain order_number. Use our own reference
      // prefix first so a payin callback can never be mistaken for a payout.
      const callbackType = String(payload.type || payload.trade_type || "").toLowerCase();
      const callbackStatus = String(payload.status || "").toLowerCase();
      const isPayout =
        outTradeNo.startsWith("PAYOUT-") ||
        callbackType.includes("payout") ||
        callbackStatus.startsWith("payout");
      if (isPayout) {
        const withdrawal = await storage.getWithdrawalByInpayOutTradeNo(outTradeNo);
        if (!withdrawal) return res.send("success");

        const status = mapInpayPayoutStatus(payload.status || payload.trade_status || payload.result);
        if (status === "approved") {
          await storage.claimWithdrawalFinalization(withdrawal.id, "approved");
        } else if (status === "rejected" || String(payload.is_reverse) === "2") {
          await storage.claimWithdrawalFinalization(withdrawal.id, "rejected");
        }
        return res.send("success");
      }

      const deposit = await storage.getDepositByInpayOutTradeNo(outTradeNo);
      if (!deposit) return res.send("success");

      const status = mapInpayPayinStatus(payload.status || payload.trade_status || payload.result);
      if (status === "approved") {
        await creditApprovedDeposit(deposit.id, "Dépôt InPay");
      } else if (status === "rejected") {
        await storage.claimDepositRejection(deposit.id);
      }
      return res.send("success");
    } catch (error: any) {
      console.error("[inpay webhook] error:", error);
      return res.status(500).send("fail");
    }
  });

  // Withdrawals
  app.post("/api/withdrawal-fee/prepare", requireAuth, (_req, res) => {
    res.status(410).json({ message: "Le prépaiement des retraits n'est plus disponible." });
  });

  app.post("/api/withdrawals", requireAuth, async (req, res) => {
    try {
      const result = await requestWithdrawal(
        req.session.userId!,
        req.body?.amount,
        storage,
        req.body?.walletId,
      );

      void sendTelegramMessage(
        [
          "💸 <b>Retrait lancé</b>",
          `Utilisateur : ${formatTelegramValue(result.user.fullName)}`,
          `Montant : <b>${formatTelegramValue(result.amount)} XOF</b>`,
          `Net après frais : ${formatTelegramValue(result.netAmount)} XOF`,
          `Méthode : ${formatTelegramValue(result.wallet.paymentMethod)}`,
          `Pays : ${formatTelegramValue(result.wallet.country)}`,
          `ID retrait : ${formatTelegramValue(result.withdrawal.id)}`,
        ].join("\n"),
      ).catch((error) => console.error("[telegram] withdrawal notification failed:", error.message));

      res.json(sanitizeWithdrawalForClient(result.withdrawal));
    } catch (error: any) {
      res.status(error.statusCode || 400).json({ message: error.message });
    }
  });

  app.get("/api/withdrawals/history", requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const [withdrawals, proofWithdrawalIds] = await Promise.all([
        storage.getUserWithdrawals(userId),
        storage.getUserWithdrawalProofIds(userId),
      ]);
      const proofSet = new Set(proofWithdrawalIds);
      res.json(withdrawals.map((withdrawal) => ({
        ...sanitizeWithdrawalForClient(withdrawal),
        proofSubmitted: proofSet.has(withdrawal.id),
      })));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/withdrawal-proofs", requireAuth, async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      const offset = Number(req.query.offset ?? 0);
      if (!Number.isSafeInteger(offset) || offset < 0 || offset > 100_000) {
        return res.status(400).json({ message: "Page de preuves invalide." });
      }
      const pageSize = 8;
      const proofs = await storage.getPublishedWithdrawalProofs(pageSize, offset);
      res.json({
        items: proofs.slice(0, pageSize),
        hasMore: proofs.length > pageSize,
      });
    } catch {
      res.status(500).json({ message: "Impossible de charger les preuves." });
    }
  });

  app.get("/api/admin/withdrawal-proofs", requireAdmin, async (_req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      res.json(await storage.getPendingWithdrawalProofs());
    } catch {
      res.status(500).json({ message: "Impossible de charger les preuves en attente." });
    }
  });

  app.post("/api/admin/withdrawal-proofs/:id/approve", requireAdmin, async (req, res) => {
    const proofId = Number(getRouteParam(req.params.id));
    const rewardAmount = req.body?.rewardAmount;
    if (!Number.isSafeInteger(proofId) || proofId <= 0) {
      return res.status(400).json({ message: "Identifiant de preuve invalide." });
    }
    if (!Number.isSafeInteger(rewardAmount) || rewardAmount < 1 || rewardAmount > 10_000_000) {
      return res.status(400).json({ message: "La récompense doit être un montant entier entre 1 et 10 000 000 FCFA." });
    }

    try {
      const result = await storage.reviewWithdrawalProof(
        proofId,
        req.session.userId!,
        "approved",
        rewardAmount,
      );
      if (!result) return res.status(409).json({ message: "Cette preuve a déjà été traitée." });

      void storage.logAdminAction(
        req.session.userId!,
        "approve_withdrawal_proof",
        result.proof.userId,
        `Preuve de retrait ${result.proof.id} validée; récompense de ${rewardAmount} FCFA créditée.`,
      ).catch((error) => console.error("[admin] withdrawal proof approval audit failed:", error));
      res.json({ success: true, balance: result.balance });
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Impossible de valider cette preuve." });
    }
  });

  app.post("/api/admin/withdrawal-proofs/:id/reject", requireAdmin, async (req, res) => {
    const proofId = Number(getRouteParam(req.params.id));
    if (!Number.isSafeInteger(proofId) || proofId <= 0) {
      return res.status(400).json({ message: "Identifiant de preuve invalide." });
    }

    try {
      const result = await storage.reviewWithdrawalProof(
        proofId,
        req.session.userId!,
        "rejected",
      );
      if (!result) return res.status(409).json({ message: "Cette preuve a déjà été traitée." });

      void storage.logAdminAction(
        req.session.userId!,
        "reject_withdrawal_proof",
        result.proof.userId,
        `Preuve de retrait ${result.proof.id} rejetée.`,
      ).catch((error) => console.error("[admin] withdrawal proof rejection audit failed:", error));
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Impossible de rejeter cette preuve." });
    }
  });

  app.post("/api/withdrawals/:id/proof", requireAuth, async (req, res) => {
    const withdrawalId = Number(getRouteParam(req.params.id));
    if (!Number.isSafeInteger(withdrawalId) || withdrawalId <= 0) {
      return res.status(400).json({ message: "Identifiant de retrait invalide." });
    }

    const validation = validateWithdrawalProof(req.body);
    if (!validation.valid) return res.status(400).json({ message: validation.message });

    try {
      const proof = await storage.submitWithdrawalProof(
        req.session.userId!,
        withdrawalId,
        validation.comment,
        validation.screenshot,
      );
      res.status(201).json({ id: proof.id, comment: proof.comment });
    } catch (error: any) {
      const message = error instanceof Error ? error.message : "";
      if (message === "Retrait introuvable.") return res.status(404).json({ message });
      if (message === "Une preuve a déjà été publiée pour ce retrait.") {
        return res.status(409).json({ message });
      }
      if (message === "La preuve est disponible uniquement pour un retrait validé.") {
        return res.status(400).json({ message });
      }
      if (error?.code === "23505") {
        return res.status(409).json({ message: "Une preuve a déjà été publiée pour ce retrait." });
      }
      res.status(500).json({ message: "Impossible de publier la preuve." });
    }
  });

  // Wallets
  app.get("/api/wallets", requireAuth, async (req, res) => {
    try {
      const wallets = await storage.getWallets(req.session.userId!);
      res.json(wallets);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/wallets", requireAuth, async (req, res) => {
    try {
      const parsedWallet = walletSchema.safeParse(req.body);
      if (!parsedWallet.success) {
        return res.status(400).json({ message: parsedWallet.error.issues[0]?.message || "Données invalides" });
      }
      const wallet = await storage.createWallet({
        userId: req.session.userId!,
        ...parsedWallet.data,
      });
      res.json(wallet);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/wallets/:id", requireAuth, async (req, res) => {
    try {
      const walletId = Number(getRouteParam(req.params.id));
      if (!Number.isSafeInteger(walletId) || walletId <= 0) {
        return res.status(404).json({ message: "Portefeuille introuvable" });
      }
      const deleted = await storage.deleteWallet(req.session.userId!, walletId);
      if (!deleted) return res.status(404).json({ message: "Portefeuille introuvable" });
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/wallets/:id/default", requireAuth, async (req, res) => {
    try {
      const walletId = Number(getRouteParam(req.params.id));
      if (!Number.isSafeInteger(walletId) || walletId <= 0) {
        return res.status(404).json({ message: "Portefeuille introuvable" });
      }
      const updated = await storage.setDefaultWallet(req.session.userId!, walletId);
      if (!updated) return res.status(404).json({ message: "Portefeuille introuvable" });
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Team
  app.get("/api/team/stats", requireAuth, async (req, res) => {
    try {
      const stats = await storage.getTeamStats(req.session.userId!);
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/team/details", requireAuth, async (req, res) => {
    try {
      const team = await storage.getDetailedTeam(req.session.userId!);
      res.json(team);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Tasks
  app.get("/api/tasks", requireAuth, async (req, res) => {
    try {
      const tasks = await storage.getTasksWithStatus(req.session.userId!);
      res.json(tasks);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/tasks/:id/claim", requireAuth, async (req, res) => {
    try {
      await storage.claimTask(req.session.userId!, parseInt(getRouteParam(req.params.id)));
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/admin/tasks/:id", requireAdmin, async (req, res) => {
    const taskId = Number.parseInt(getRouteParam(req.params.id), 10);
    if (!Number.isSafeInteger(taskId) || taskId < 1) {
      return res.status(400).json({ message: "Identifiant de tâche invalide." });
    }

    const parsed = invitationTaskUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: "Vérifiez le texte, le nombre d’invitations et la récompense." });
    }

    try {
      const task = await storage.updateInvitationTask(taskId, parsed.data);
      if (!task) return res.status(404).json({ message: "Tâche active introuvable." });
      await storage.logAdminAction(
        req.session.userId!,
        "update_invitation_task",
        null,
        `Tâche ${task.id} modifiée : seuil ${task.requiredInvites}, récompense ${task.reward} FCFA.`,
      );
      return res.json(task);
    } catch (error: any) {
      console.error("[tasks] admin update failed:", error?.message || error);
      return res.status(500).json({ message: "Impossible d’enregistrer cette tâche." });
    }
  });

  app.delete("/api/admin/tasks/:id", requireAdmin, async (req, res) => {
    const taskId = Number.parseInt(getRouteParam(req.params.id), 10);
    if (!Number.isSafeInteger(taskId) || taskId < 1) {
      return res.status(400).json({ message: "Identifiant de tâche invalide." });
    }

    try {
      const task = await storage.archiveInvitationTask(taskId);
      if (!task) return res.status(404).json({ message: "Tâche active introuvable." });
      await storage.logAdminAction(
        req.session.userId!,
        "archive_invitation_task",
        null,
        `Tâche ${task.id} masquée de la liste active; l’historique des récompenses est conservé.`,
      );
      return res.json({ success: true });
    } catch (error: any) {
      console.error("[tasks] admin archive failed:", error?.message || error);
      return res.status(500).json({ message: "Impossible de supprimer cette tâche." });
    }
  });

  app.get("/api/daily-checkin/status", requireAuth, async (req, res) => {
    try {
      const [user, settings] = await Promise.all([
        storage.getUser(req.session.userId!),
        storage.getSettings(),
      ]);
      if (!user) return res.status(404).json({ message: "Utilisateur non trouvé." });

      return res.json({
        amount: getDailyCheckinBonus(settings.dailyCheckinBonus),
        claimedToday: isDailyCheckinAlreadyClaimedToday(user.lastDailyBonusClaim),
      });
    } catch (error: any) {
      return res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/daily-checkin/claim", requireAuth, async (req, res) => {
    try {
      const result = await storage.claimDailyCheckinBonus(req.session.userId!);
      if (!result.userFound) {
        return res.status(404).json({ message: "Utilisateur non trouvé." });
      }
      if (!result.claimed) {
        return res.status(409).json({
          alreadyClaimed: true,
          message: "Vous avez déjà récupéré votre bonus pour aujourd'hui. Revenez demain.",
        });
      }
      if (result.amount === undefined) {
        throw new Error("Le montant du bonus quotidien n’a pas été retourné.");
      }

      return res.json({
        success: true,
        amount: result.amount,
        balance: result.balance,
      });
    } catch (error: any) {
      return res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/fortune-wheel/status", requireAuth, async (req, res) => {
    try {
      const status = await storage.getFortuneWheelStatus(req.session.userId!);
      if (!status.userFound) {
        return res.status(404).json({ message: "Utilisateur non trouvé." });
      }
      return res.json({ availableSpins: status.availableSpins });
    } catch (error: any) {
      return res.status(500).json({ message: error.message });
    }
  });

  // The server consumes a free spin, selects the prize, and credits the deposit wallet atomically.
  app.post("/api/fortune-wheel/spin", requireAuth, async (req, res) => {
    try {
      const outcome = selectFortuneWheelOutcome(
        randomInt(100),
        randomInt(100),
        randomInt(FORTUNE_WHEEL_PRIZES.length),
      );
      const amount = outcome.won ? FORTUNE_WHEEL_PRIZES[outcome.prizeIndex] : null;
      const spin = await storage.spinFortuneWheel(req.session.userId!, amount);

      if (!spin.userFound) {
        return res.status(404).json({ message: "Utilisateur non trouvé." });
      }
      if (!spin.claimed) {
        return res.status(400).json({
          message: "Vous n'avez pas de tour gratuit disponible.",
          canSpin: false,
          availableSpins: 0,
        });
      }

      if (!outcome.won) {
        return res.json({
          success: true,
          won: false,
          amount: null,
          prizeIndex: null,
          lossBoundaryIndex: outcome.lossBoundaryIndex,
          availableSpins: spin.availableSpins,
          message: "Désolé, vous n'avez rien gagné cette fois-ci.",
        });
      }

      return res.json({
        success: true,
        won: true,
        amount,
        prizeIndex: outcome.prizeIndex,
        lossBoundaryIndex: null,
        availableSpins: spin.availableSpins,
        message: `Vous avez gagné ${amount} FCFA !`,
      });
    } catch (error: any) {
      return res.status(500).json({ message: error.message });
    }
  });

  // Transactions
  app.get("/api/transactions", requireAuth, async (req, res) => {
    try {
      const transactions = await storage.getUserTransactions(req.session.userId!);
      res.json(transactions);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/announcements", requireAuth, async (_req, res) => {
    try {
      const announcements = parseAnnouncementPosts(await storage.getSetting("accountAnnouncements"));
      res.json(announcements);
    } catch {
      res.status(500).json({ message: "Impossible de charger les annonces." });
    }
  });

  // Settings
  app.get("/api/settings", async (req, res) => {
    try {
      const settings = await storage.getSettings();
      res.json(publicSettings(settings));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/settings/home-popup", async (_req, res) => {
    try {
      const settings = await storage.getSettings();
      res.json({
        groupLink: settings.groupLink || "",
        popupButtonLabel: settings.popupButtonLabel || "",
        level1Commission: settings.level1Commission,
        signupBonus: settings.signupBonus,
        dailyCheckinBonus: settings.dailyCheckinBonus,
        maxWithdrawalsPerDay: settings.maxWithdrawalsPerDay,
        withdrawalStartHour: settings.withdrawalStartHour,
        withdrawalEndHour: settings.withdrawalEndHour,
        disableSundayWithdrawals: settings.disableSundayWithdrawals,
        popupMessage: settings.popupMessage || "",
        popupImage: settings.popupImage || "",
      });
    } catch {
      res.status(500).json({ message: "Impossible de charger le contenu du popup." });
    }
  });

  app.get("/api/settings/links", async (req, res) => {
    try {
      const settings = await storage.getSettings();
      res.json({
        supportLink: settings.supportLink || "https://t.me/intelappgroup",
        support2Link: settings.support2Link || "https://t.me/intelappgroup",
        channelLink: settings.channelLink || "https://t.me/intelappgroup",
        groupLink: settings.groupLink || "https://t.me/intelappgroup",
        supportType: settings.supportType || "telegram",
        support2Type: settings.support2Type || "telegram",
        channelType: settings.channelType || "telegram",
        groupType: settings.groupType || "telegram",
        supportEnabled: settings.supportEnabled !== "false",
        support2Enabled: settings.support2Enabled !== "false",
        channelEnabled: settings.channelEnabled !== "false",
        groupEnabled: settings.groupEnabled !== "false",
        supportLabel: settings.supportLabel || "Service client",
        support2Label: settings.support2Label || "Service client 2",
        channelLabel: settings.channelLabel || "Chaîne officielle",
        groupLabel: settings.groupLabel || "Groupe de discussion",
        withdrawalStartHour: settings.withdrawalStartHour || "9",
        withdrawalEndHour: settings.withdrawalEndHour || "17",
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/settings/withdrawal", requireAuth, async (req, res) => {
    try {
      const settings = await storage.getSettings();
      res.json({
        withdrawalFees: parseFloat(settings.withdrawalFees || "18"),
        withdrawalStartHour: parseInt(settings.withdrawalStartHour || "9"),
        withdrawalEndHour: parseInt(settings.withdrawalEndHour || "17"),
        withdrawalTimezone: settings.withdrawalTimezone || DEFAULT_WITHDRAWAL_TIME_ZONE,
        disableSundayWithdrawals: settings.disableSundayWithdrawals === "true",
        disableAllWithdrawals: settings.disableAllWithdrawals === "true",
        withdrawalBlockReason: settings.disableAllWithdrawals === "true"
          ? settings.withdrawalBlockReason || ""
          : "",
        maxWithdrawalsPerDay: parseInt(settings.maxWithdrawalsPerDay || "1"),
        minWithdrawal: parseInt(settings.minWithdrawal || "1000"),
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Admin routes
  app.get("/api/admin/stats", requireAdmin, async (req, res) => {
    try {
      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;
      const stats = await storage.getStats(startDate, endDate);
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/admin/deposits", requireAdmin, async (req, res) => {
    try {
      const status = req.query.status as string || "pending";
      const deposits = await storage.getDeposits(status === "pending" ? "pending" : undefined);
      const filtered = status === "all" ? deposits : deposits.filter(d => d.status === status);
      res.json(filtered.map(sanitizeDepositReview));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/admin/deposits/:id/drimpay/status", requireAdmin, async (req, res) => {
    try {
      const deposit = await storage.getDeposit(Number.parseInt(getRouteParam(req.params.id), 10));
      if (!deposit || !deposit.drimpayOrderId) {
        return res.status(404).json({ message: "Dépôt DrimPay introuvable" });
      }
      if (deposit.status === "approved") {
        return res.json({ status: deposit.status });
      }
      if (!deposit.drimpayReference || !isDrimPayConfigured()) {
        return res.status(400).json({ message: "Référence ou configuration DrimPay manquante" });
      }
      const providerStatus = await drimPayGetPayin(deposit.drimpayReference);
      const normalizedProviderStatus = mapDrimPayStatus(unwrapDrimPayResponse(providerStatus).status);
      const updated = await reconcileDrimPayDeposit(deposit, providerStatus);
      return res.json({ status: updated.status, providerStatus: normalizedProviderStatus });
    } catch (error: any) {
      console.error("[drimpay] admin payin status error:", error?.message || error);
      return res.status(502).json({ message: error.message || "Impossible de vérifier le dépôt DrimPay" });
    }
  });

  app.post("/api/admin/deposits/:id/clapay/status", requireAdmin, async (req, res) => {
    const depositId = Number.parseInt(getRouteParam(req.params.id), 10);
    try {
      if (!isClapayConfigured()) {
        return res.status(503).json({ message: "Clapay n'est pas configuré sur le serveur." });
      }
      const deposit = await storage.getDeposit(depositId);
      if (!deposit || !deposit.clapayTransactionId) {
        return res.status(404).json({ message: "Dépôt Clapay introuvable." });
      }
      if (!deposit.clapaySignature) {
        return res.status(409).json({ message: "Clapay n'a pas encore fourni la signature de suivi." });
      }
      if (["approved", "rejected"].includes(deposit.status)) {
        return res.json({ status: deposit.status });
      }
      const result = await clapayCheckStatus(deposit.clapaySignature);
      const updated = await reconcileClapayDeposit(deposit, result);
      await storage.logAdminAction(
        req.session.userId!,
        "check_clapay_deposit_status",
        deposit.userId,
        `Vérification du dépôt Clapay ${deposit.id}`,
      );
      return res.json({
        status: updated?.status || deposit.status,
        providerStatus: unwrapClapayResponse(result).status || "UNKNOWN",
      });
    } catch (error: any) {
      console.error("[clapay] admin deposit status error:", error?.message || error);
      return res.status(502).json({ message: error.message || "Impossible de vérifier le dépôt Clapay." });
    }
  });

  app.post("/api/admin/deposits/:id/approve", requireAdmin, async (req, res) => {
    try {
      const deposit = await creditApprovedDeposit(
        parseInt(getRouteParam(req.params.id)),
        "Dépôt validé par l’administration",
        req.session.userId!,
        true,
      );
      if (!deposit) return res.status(409).json({ message: "Ce dépôt a déjà été traité." });
      if (deposit.drimpayOrderId) {
        await storage.clearDrimPayStatusCheckCount(deposit.id).catch(() => undefined);
      }

      await storage.logAdminAction(
        req.session.userId!,
        "approve_deposit",
        deposit.userId,
        `Dépôt ${deposit.id} approuvé: ${deposit.amount} FCFA; compte de paiement ${deposit.accountNumber || "non renseigné"}; opérateur ${deposit.paymentMethod || deposit.channelName || "non renseigné"}.`,
      );
      res.json(sanitizeDepositForClient(deposit));
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/admin/deposits/:id/reject", requireAdmin, async (req, res) => {
    try {
      const { ban } = req.body;
      const depositId = parseInt(getRouteParam(req.params.id));
      const deposit = await storage.claimDepositRejection(depositId, {
        processedBy: req.session.userId!,
        clearScreenshot: true,
      });
      if (!deposit) return res.status(409).json({ message: "Ce dépôt a déjà été traité." });
      if (deposit.drimpayOrderId) {
        await storage.clearDrimPayStatusCheckCount(deposit.id).catch(() => undefined);
      }

      if (ban === true) {
        await storage.updateUser(deposit.userId, { isBanned: true });
        await storage.logAdminAction(req.session.userId!, "ban_user", deposit.userId, "Utilisateur banni pour fraude.");
      }

      await storage.logAdminAction(
        req.session.userId!,
        "reject_deposit",
        deposit.userId,
        `Dépôt ${deposit.id} rejeté; compte de paiement ${deposit.accountNumber || "non renseigné"}; opérateur ${deposit.paymentMethod || deposit.channelName || "non renseigné"}.`,
      );
      res.json(sanitizeDepositForClient(deposit));
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/admin/verify-pin", requireAuth, async (req, res) => {
    try {
      const { pin } = req.body;
      const user = await storage.getUser(req.session.userId!);
      
      if (!user?.isAdmin || user.isBanned) {
        return res.status(403).json({ message: "Acces refuse" });
      }
      
      // If password is not required for this admin, auto-verify
      if (user.isAdminPasswordRequired === false) {
        req.session.adminPinVerifiedForUserId = user.id;
        return res.json({ success: true });
      }

      if (!user.adminPin) {
        return res.status(400).json({ message: "Code PIN non configure" });
      }

      const clientKey = getClientKey(req);
      const accountIdentifier = `admin:${user.id}`;
      const pinLimit = await enforceSecurityRateLimits(
        "admin-pin",
        clientKey,
        accountIdentifier,
        MAX_ADMIN_PIN_ATTEMPTS * 4,
        MAX_ADMIN_PIN_ATTEMPTS,
        ADMIN_PIN_BLOCK_DURATION_MS,
      );
      if (!pinLimit.allowed) {
        res.setHeader("Retry-After", String(pinLimit.retryAfterSeconds));
        return res.status(429).json({ message: "Trop de tentatives. Réessayez plus tard." });
      }
      
      const submittedPin = typeof pin === "string" ? pin : "";
      const validPin = await verifyAdminPin(submittedPin, user.adminPin);
      if (!validPin) {
        return res.status(401).json({ message: "Code PIN incorrect" });
      }
      
      await clearSecurityRateLimits("admin-pin", clientKey, accountIdentifier);
      if (!isBcryptHash(user.adminPin)) {
        await storage.updateUser(user.id, { adminPin: submittedPin });
      }
      req.session.adminPinVerifiedForUserId = user.id;
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/admin/withdrawals", requireAdmin, async (req, res) => {
    try {
      const status = req.query.status as string || "pending";
      const withdrawals = await storage.getWithdrawals(status === "pending" ? "pending" : undefined);
      const filtered = status === "all" ? withdrawals : withdrawals.filter(w => w.status === status);
      res.json(filtered.map(sanitizeWithdrawalReview));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/admin/withdrawals/:id/approve", requireAdmin, async (req, res) => {
    try {
      const withdrawalId = parseInt(getRouteParam(req.params.id));
      const withdrawal = await storage.claimWithdrawalFinalization(
        withdrawalId,
        "approved",
        req.session.userId!,
        false,
      );
      if (!withdrawal) return res.status(409).json({ message: "Ce retrait a déjà été traité." });

      await storage.logAdminAction(
        req.session.userId!,
        "approve_withdrawal",
        withdrawal.userId,
        `Retrait ${withdrawal.id} approuvé: ${withdrawal.netAmount} FCFA; compte destinataire ${withdrawal.accountNumber}; titulaire ${withdrawal.accountName}; pays ${withdrawal.country}; opérateur ${withdrawal.paymentMethod}.`,
      );
      res.json(sanitizeWithdrawalForClient(withdrawal));
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/admin/withdrawals/:id/reject", requireAdmin, async (req, res) => {
    try {
      const withdrawal = await storage.claimWithdrawalFinalization(
        parseInt(getRouteParam(req.params.id)),
        "rejected",
        req.session.userId!,
        false,
      );
      if (!withdrawal) return res.status(409).json({ message: "Ce retrait a déjà été traité." });

      await storage.logAdminAction(
        req.session.userId!,
        "reject_withdrawal",
        withdrawal.userId,
        `Retrait ${withdrawal.id} rejeté et remboursé; compte destinataire ${withdrawal.accountNumber}; titulaire ${withdrawal.accountName}; pays ${withdrawal.country}; opérateur ${withdrawal.paymentMethod}.`,
      );
      res.json(sanitizeWithdrawalForClient(withdrawal));
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/admin/withdrawals/:id/inpay", requireAdmin, async (req, res) => {
    try {
      const withdrawalId = parseInt(getRouteParam(req.params.id));
      const allWithdrawals = await storage.getWithdrawals();
      const withdrawal = allWithdrawals.find((item) => item.id === withdrawalId);
      if (!withdrawal) return res.status(404).json({ message: "Retrait non trouvé" });
      if (withdrawal.status !== "pending") {
        return res.status(409).json({ message: "Ce retrait a déjà été traité ou envoyé" });
      }

      const settings = await storage.getSettings();
      const country = withdrawal.country.trim().toUpperCase();
      if (!isInpayCountryEnabled(country, settings) || !isInpayConfigured(country, settings)) {
        return res.status(400).json({ message: `InPay n'est pas configuré pour ${country}` });
      }
      const account = getInpayAccount(country, settings);
      const bankCode = inpayResolveBankCode(country, withdrawal.paymentMethod);
      const outTradeNo = inpayCreateOutTradeNo("PAYOUT", withdrawal.id, withdrawal.userId);
      const result = await inpayCreatePayout({
        amount: withdrawal.netAmount,
        country,
        merchantId: account.merchantId,
        apiKey: account.apiKey,
        customerName: withdrawal.accountName,
        customerMobile: withdrawal.accountNumber,
        customerEmail: `user${withdrawal.userId}@tonnew.app`,
        bankCode,
        accountNumber: withdrawal.accountNumber,
        notificationUrl: `${getPublicBaseUrl(req)}/api/webhooks/inpay`,
        outTradeNo,
      });
      const updated = await storage.updateWithdrawal(withdrawal.id, {
        status: "processing",
        inpayOutTradeNo: outTradeNo,
        inpayOrderNumber: result.orderNumber || null,
      });
      await storage.logAdminAction(
        req.session.userId!,
        "send_withdrawal_to_inpay",
        withdrawal.userId,
        `Retrait ${withdrawal.id} envoyé à InPay: ${withdrawal.netAmount} FCFA; compte ${withdrawal.accountNumber}; titulaire ${withdrawal.accountName}; opérateur ${withdrawal.paymentMethod}; pays ${country}.`,
      );
      res.json(updated ? sanitizeWithdrawalForClient(updated) : updated);
    } catch (error: any) {
      void sendTelegramInpayError({
        operation: "Retrait payout",
        error,
        recordId: getRouteParam(req.params.id),
      }).catch((notificationError) => {
        console.error("[telegram] InPay payout error notification failed:", notificationError.message);
      });
      console.error("[inpay] payout error:", error);
      res.status(400).json({ message: error.message || "Erreur d'envoi InPay" });
    }
  });

  app.post("/api/admin/withdrawals/:id/drimpay", requireAdmin, async (req, res) => {
    const withdrawalId = Number.parseInt(getRouteParam(req.params.id), 10);
    let externalRef: string | undefined;
    try {
      const withdrawal = await storage.getWithdrawal(withdrawalId);
      if (!withdrawal) return res.status(404).json({ message: "Retrait non trouvé" });
      if (withdrawal.status !== "pending") {
        return res.status(409).json({ message: "Ce retrait a déjà été traité ou envoyé." });
      }
      if (!isDrimPayConfigured() || !isDrimPayWebhookConfigured()) {
        return res.status(503).json({ message: "DrimPay n'est pas configuré sur le serveur" });
      }

      const settings = await storage.getSettings();
      const country = withdrawal.country.trim().toUpperCase();
      if (!isDrimPayCountryEnabled(settings, "Payout", country)) {
        return res.status(403).json({ message: `Les retraits DrimPay ne sont pas activés pour ${country}` });
      }
      const countryRecord = (await storage.getActiveCountries()).find(
        (item) => item.code.toUpperCase() === country,
      );
      if (!countryRecord) return res.status(400).json({ message: "Pays indisponible" });

      const operators = drimPayOperatorsForCountry(
        country,
        parseDrimPayOperators(countryRecord.operators),
      );
      const operatorSlug = getDrimPayOperatorSlug(country, withdrawal.paymentMethod);
      const operator = operators.find((item) => item.id === operatorSlug);
      if (!operator) {
        return res.status(400).json({ message: "Opérateur de retrait non disponible dans DrimPay" });
      }
      const phone = normalizeDrimPayPhone(withdrawal.accountNumber, countryRecord.phonePrefix);
      const baseUrl = getPublicBaseUrl(req);
      if (!baseUrl.startsWith("https://")) {
        return res.status(400).json({ message: "DrimPay exige une URL webhook publique en HTTPS" });
      }

      externalRef = `DRIMPAY-PAYOUT-${withdrawal.id}`;
      const claimed = await storage.claimDrimPayWithdrawal(withdrawal.id, externalRef);
      if (!claimed) return res.status(409).json({ message: "Ce retrait est déjà en cours de traitement." });

      const initiated = unwrapDrimPayResponse(await drimPayInitiatePayout({
        amount: withdrawal.netAmount,
        currency: countryRecord.currency,
        country_code: country,
        operator: operator.id,
        phone,
        external_ref: externalRef,
        webhook_url: `${baseUrl}/api/webhooks/drimpay`,
        description: createDrimPayDescription("PAYOUT", withdrawal.id),
      }));
      if (initiated.external_ref && String(initiated.external_ref) !== externalRef) {
        throw new Error("DrimPay a retourné une référence externe différente.");
      }
      const providerReference = typeof initiated.reference === "string"
        ? initiated.reference.trim()
        : "";
      if (providerReference) {
        await storage.updateWithdrawal(withdrawal.id, { drimpayReference: providerReference });
      }
      const current = await storage.getWithdrawal(withdrawal.id);
      if (!current) throw new Error("Retrait introuvable après l'envoi DrimPay.");
      const updated = await reconcileDrimPayPayout(current, initiated);
      await storage.logAdminAction(
        req.session.userId!,
        "send_withdrawal_to_drimpay",
        withdrawal.userId,
        `Retrait ${withdrawal.id} envoyé à DrimPay: ${withdrawal.netAmount} FCFA; compte ${withdrawal.accountNumber}; titulaire ${withdrawal.accountName}; opérateur ${withdrawal.paymentMethod}; pays ${country}.`,
      );
      return res.json(updated ? sanitizeWithdrawalForClient(updated) : updated);
    } catch (error: any) {
      if (
        externalRef &&
        error instanceof DrimPayApiError &&
        error.status >= 400 &&
        error.status < 500
      ) {
        await storage.releaseDrimPayWithdrawal(withdrawalId, externalRef).catch(() => undefined);
      }
      console.error("[drimpay] payout error:", error?.message || error);
      return res.status(error instanceof DrimPayApiError && error.status >= 400 && error.status < 500 ? 400 : 502)
        .json({
          message: error.message || "Erreur d'envoi DrimPay",
          statusCheckRequired: Boolean(externalRef) && !(error instanceof DrimPayApiError && error.status >= 400 && error.status < 500),
        });
    }
  });

  app.post("/api/admin/withdrawals/:id/drimpay/status", requireAdmin, async (req, res) => {
    try {
      const withdrawal = await storage.getWithdrawal(Number.parseInt(getRouteParam(req.params.id), 10));
      if (!withdrawal) return res.status(404).json({ message: "Retrait non trouvé" });
      if (!withdrawal.drimpayExternalRef && !withdrawal.drimpayReference) {
        return res.status(400).json({ message: "Ce retrait ne possède pas de référence DrimPay." });
      }
      if (!isDrimPayConfigured()) {
        return res.status(503).json({ message: "DrimPay n'est pas configuré sur le serveur" });
      }
      if (withdrawal.status === "approved" || withdrawal.status === "rejected") {
        return res.json(sanitizeWithdrawalForClient(withdrawal));
      }
      const reference = withdrawal.drimpayReference || withdrawal.drimpayExternalRef!;
      const providerStatus = await drimPayGetPayout(reference);
      const updated = await reconcileDrimPayPayout(withdrawal, providerStatus);
      return res.json(updated ? sanitizeWithdrawalForClient(updated) : updated);
    } catch (error: any) {
      console.error("[drimpay] payout status error:", error?.message || error);
      return res.status(502).json({ message: error.message || "Impossible de vérifier le retrait DrimPay." });
    }
  });

  app.post("/api/admin/withdrawals/:id/clapay", requireAdmin, async (req, res) => {
    const withdrawalId = Number.parseInt(getRouteParam(req.params.id), 10);
    let transactionId = "";
    try {
      const withdrawal = await storage.getWithdrawal(withdrawalId);
      if (!withdrawal) return res.status(404).json({ message: "Retrait introuvable." });
      if (withdrawal.status !== "pending") {
        return res.status(409).json({ message: "Ce retrait a déjà été traité ou envoyé." });
      }
      if (!isClapayConfigured() || !isClapayWebhookConfigured()) {
        return res.status(503).json({ message: "Clapay n'est pas entièrement configuré sur le serveur." });
      }
      const settings = await storage.getSettings();
      const country = withdrawal.country.trim().toUpperCase();
      if (!isClapayCountryEnabled(settings, "Payout", country)) {
        return res.status(403).json({ message: `Les retraits Clapay ne sont pas activés pour ${country}.` });
      }
      const countryRecord = (await storage.getActiveCountries()).find(
        (item) => item.code.trim().toUpperCase() === country,
      );
      if (!countryRecord) return res.status(400).json({ message: "Pays indisponible." });

      await clapayGetCountryData(country);
      const providerOperators = await clapayGetOperators(country);
      const configuredOperators = parseDrimPayOperators(countryRecord.operators);
      const payoutOperators = filterConfiguredClapayOperators(configuredOperators, providerOperators, "CASHIN");
      const normalizeName = (value: string) => value.normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const requestedOperator = normalizeName(withdrawal.paymentMethod);
      const operator = payoutOperators.find((item) => normalizeName(item.name) === requestedOperator);
      if (!operator) {
        return res.status(400).json({ message: "Cet opérateur n'est pas autorisé pour les retraits Clapay." });
      }
      if (operator.requiresOtp) {
        return res.status(400).json({
          message: "Clapay exige un code opérateur qui n'est pas disponible pour l'envoi automatique de ce retrait.",
        });
      }
      const expectedPhoneLength = Number(
        (await clapayGetCountryData(country)).phone_length || 0,
      ) || undefined;
      const phone = normalizeClapayPhone(withdrawal.accountNumber, countryRecord.phonePrefix, expectedPhoneLength);
      const baseUrl = getPaymentWebhookBaseUrl(req);
      if (!baseUrl.startsWith("https://")) {
        return res.status(400).json({ message: "Clapay exige une URL webhook publique en HTTPS." });
      }

      transactionId = `SCOTGOLD-PAYOUT-${withdrawal.id}`;
      const claimed = await storage.claimClapayWithdrawal(withdrawal.id, transactionId);
      if (!claimed) {
        return res.status(409).json({ message: "Ce retrait est déjà en cours de traitement." });
      }
      const nameParts = withdrawal.accountName.trim().split(/\s+/);
      const firstName = nameParts.shift() || "Client";
      const lastName = nameParts.join(" ") || firstName;
      const initiated = unwrapClapayResponse(await clapayInitiatePayment({
        transaction_id: transactionId,
        additional_infos: {
          customer_email: `customer-${withdrawal.userId}@example.invalid`,
          customer_firstname: firstName,
          customer_lastname: lastName,
          customer_phone: phone,
        },
        amount: withdrawal.netAmount,
        callback_url: `${baseUrl}/api/webhooks/clapay`,
        return_url: `${baseUrl}/withdrawal`,
        country_code: country,
        operators_code: [operator.id],
        method: "CASHIN",
        tunnel: "API",
      }));
      const signature = String(initiated.signature || "").trim();
      if (!signature) {
        return res.status(502).json({
          message: "Clapay n'a pas fourni de signature de suivi. Ne renvoyez pas ce retrait.",
          statusCheckRequired: true,
        });
      }
      if (initiated.transaction_id && String(initiated.transaction_id) !== transactionId) {
        await storage.updateWithdrawal(withdrawal.id, { clapaySignature: signature });
        return res.status(502).json({
          message: "Clapay a renvoyé une référence inattendue. Vérifiez le statut avant toute nouvelle action.",
          statusCheckRequired: true,
        });
      }
      await storage.updateWithdrawal(withdrawal.id, { clapaySignature: signature });

      let updated = await storage.getWithdrawal(withdrawal.id);
      if (!updated) throw new Error("Retrait introuvable après l'envoi à Clapay.");
      try {
        const status = await clapayCheckStatus(signature);
        updated = await reconcileClapayWithdrawal(updated, status) || updated;
      } catch (statusError: any) {
        console.warn("[clapay] payout accepted; status check deferred:", statusError?.message || statusError);
      }
      await storage.logAdminAction(
        req.session.userId!,
        "send_withdrawal_to_clapay",
        withdrawal.userId,
        `Retrait ${withdrawal.id} envoyé à Clapay: ${withdrawal.netAmount} FCFA; compte ${withdrawal.accountNumber}; titulaire ${withdrawal.accountName}; opérateur ${withdrawal.paymentMethod}; pays ${country}.`,
      );
      return res.json(updated ? sanitizeWithdrawalForClient(updated) : updated);
    } catch (error: any) {
      if (transactionId && error?.providerRejected) {
        await storage.releaseClapayWithdrawal(withdrawalId, transactionId).catch(() => undefined);
      }
      console.error("[clapay] payout error:", error?.message || error);
      return res.status(error?.providerRejected ? 400 : 502).json({
        message: error.message || "Erreur d'envoi Clapay.",
        statusCheckRequired: Boolean(transactionId) && !error?.providerRejected,
      });
    }
  });

  app.post("/api/admin/withdrawals/:id/clapay/status", requireAdmin, async (req, res) => {
    const withdrawalId = Number.parseInt(getRouteParam(req.params.id), 10);
    try {
      if (!isClapayConfigured()) {
        return res.status(503).json({ message: "Clapay n'est pas configuré sur le serveur." });
      }
      const withdrawal = await storage.getWithdrawal(withdrawalId);
      if (!withdrawal || !withdrawal.clapayTransactionId) {
        return res.status(404).json({ message: "Retrait Clapay introuvable." });
      }
      if (!withdrawal.clapaySignature) {
        return res.status(409).json({ message: "Clapay n'a pas encore fourni de signature de suivi." });
      }
      if (["approved", "rejected"].includes(withdrawal.status)) {
        return res.json(sanitizeWithdrawalForClient(withdrawal));
      }
      const result = await clapayCheckStatus(withdrawal.clapaySignature);
      const updated = await reconcileClapayWithdrawal(withdrawal, result);
      await storage.logAdminAction(
        req.session.userId!,
        "check_clapay_withdrawal_status",
        withdrawal.userId,
        `Vérification du retrait Clapay ${withdrawal.id}`,
      );
      return res.json(updated ? sanitizeWithdrawalForClient(updated) : updated);
    } catch (error: any) {
      console.error("[clapay] admin payout status error:", error?.message || error);
      return res.status(502).json({ message: error.message || "Impossible de vérifier le retrait Clapay." });
    }
  });

  app.post("/api/admin/withdrawals/:id/ppaypros", requireAdmin, async (req, res) => {
    const withdrawalId = parseInt(getRouteParam(req.params.id), 10);
    try {
      const withdrawal = await storage.getWithdrawal(withdrawalId);
      if (!withdrawal) return res.status(404).json({ message: "Retrait non trouvé" });
      if (withdrawal.status !== "pending") {
        return res.status(409).json({ message: "Ce retrait a déjà été traité ou envoyé." });
      }
      const settings = await storage.getSettings();
      if (settings.ppayprosPayoutEnabled !== "true") {
        return res.status(403).json({ message: "Les retraits PPayPros sont désactivés dans les paramètres." });
      }
      const payoutCountry = withdrawal.country.trim().toUpperCase();
      if (!isPpayProsPayoutEnabledForCountry(payoutCountry, settings)) {
        return res.status(400).json({
          message: payoutCountry === "TG"
            ? "Le retrait PPayPros au Togo reste bloqué jusqu’à confirmation dans les paramètres."
            : payoutCountry === "CI"
              ? "Le retrait PPayPros en Côte d’Ivoire reste bloqué jusqu’à confirmation dans les paramètres."
              : "PPayPros est activé uniquement pour les retraits des pays confirmés.",
        });
      }

      // Validate country-specific credentials and phone before claiming the withdrawal.
      getPpayProsCredentials(payoutCountry);
      getPpayProsPayoutAccountCode(payoutCountry, withdrawal.paymentMethod);
      const accountPhone = payoutCountry === "BJ"
        ? formatPpayProsBeninPhone(withdrawal.accountNumber)
        : formatPpayProsPhone(withdrawal.accountNumber, payoutCountry);
      const amount = toPpayProsAmount(withdrawal.netAmount);
      const merchantOrderNo = createPpayProsMerchantOrderNo("payout", withdrawal.id);
      const claimed = await storage.claimPpayProsWithdrawal(withdrawal.id, merchantOrderNo);
      if (!claimed) {
        return res.status(409).json({ message: "Ce retrait est déjà en cours de traitement." });
      }

      try {
        const result = await createPpayProsPayout({
          country: payoutCountry,
          merchantOrderNo,
          amountXof: withdrawal.netAmount,
          accountName: withdrawal.accountName,
          accountNumber: accountPhone,
          paymentMethod: withdrawal.paymentMethod,
          accountPhone,
          accountEmail: `user${withdrawal.userId}@tonnew.app`,
          notifyUrl: `${getPublicBaseUrl(req)}/api/webhooks/ppaypros/payout`,
        });
        if (result.mchOrderNo && String(result.mchOrderNo) !== merchantOrderNo) {
          throw new Error("PPayPros a renvoyé une référence de retrait différente.");
        }

        const transferId = result.transferId ? String(result.transferId) : undefined;
        if (transferId) {
          await storage.updateWithdrawal(withdrawal.id, { omnipayId: transferId });
        }
        let updated = await storage.getWithdrawal(withdrawal.id);
        if (updated && result.state !== undefined && result.state !== null) {
          updated = await reconcilePpayProsPayout(updated, merchantOrderNo, result.state, transferId) || updated;
        }
        await storage.logAdminAction(
          req.session.userId!,
          "send_withdrawal_to_ppaypros",
          withdrawal.userId,
          `Retrait ${withdrawal.id} envoyé à PPayPros: ${withdrawal.netAmount} FCFA; compte ${withdrawal.accountNumber}; titulaire ${withdrawal.accountName}; opérateur ${withdrawal.paymentMethod}; pays ${withdrawal.country}.`,
        );
        return res.json(updated ? sanitizeWithdrawalForClient(updated) : updated);
      } catch (error: any) {
        if (error instanceof PpayProsApiError && error.providerRejected) {
          await storage.releasePpayProsWithdrawal(withdrawal.id, merchantOrderNo);
        }
        console.error("[ppaypros] payout error:", error.message);
        return res.status(502).json({
          message: error.message || "Erreur d'envoi PPayPros",
          statusCheckRequired: !(error instanceof PpayProsApiError && error.providerRejected),
        });
      }
    } catch (error: any) {
      console.error("[ppaypros] payout setup error:", error.message);
      return res.status(400).json({ message: error.message || "Erreur de configuration PPayPros" });
    }
  });

  app.post("/api/admin/withdrawals/:id/ppaypros/status", requireAdmin, async (req, res) => {
    const withdrawalId = parseInt(getRouteParam(req.params.id), 10);
    try {
      const withdrawal = await storage.getWithdrawal(withdrawalId);
      if (!withdrawal) return res.status(404).json({ message: "Retrait non trouvé" });
      const merchantOrderNo = createPpayProsMerchantOrderNo("payout", withdrawal.id);
      if (
        !["BJ", "TG", "CI"].includes(withdrawal.country.trim().toUpperCase()) ||
        withdrawal.omnipayReference !== merchantOrderNo
      ) {
        return res.status(400).json({ message: "Ce retrait ne possède pas de référence PPayPros." });
      }
      if (withdrawal.status === "approved" || withdrawal.status === "rejected") {
        return res.json(sanitizeWithdrawalForClient(withdrawal));
      }

      const result = await queryPpayProsPayout({
        country: withdrawal.country,
        merchantOrderNo,
        transferId: withdrawal.omnipayId,
      });
      if (result.mchOrderNo && String(result.mchOrderNo) !== merchantOrderNo) {
        return res.status(502).json({ message: "PPayPros a renvoyé une autre référence de retrait." });
      }
      if (
        result.amount !== undefined &&
        Number(result.amount) !== toPpayProsAmount(withdrawal.netAmount)
      ) {
        return res.status(502).json({ message: "Le montant retourné par PPayPros ne correspond pas au retrait." });
      }
      const updated = await reconcilePpayProsPayout(
        withdrawal,
        merchantOrderNo,
        result.state,
        result.transferId ? String(result.transferId) : undefined,
      );
      return res.json(updated ? sanitizeWithdrawalForClient(updated) : updated);
    } catch (error: any) {
      console.error("[ppaypros] payout status error:", error.message);
      return res.status(502).json({ message: error.message || "Impossible de vérifier le statut PPayPros." });
    }
  });

  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    try {
      const search = (req.query.search as string) || "";
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = (page - 1) * limit;
      
      const { users: allUsers, total } = await storage.getAllUsers(search, limit, offset);
      const usersWithTeam = await Promise.all(allUsers.map(async (user) => {
        const teamStats = await storage.getTeamStatsSimple(user.id);
        return { ...sanitizeUserForClient(user), ...teamStats, referrerName: null };
      }));
      res.json({ users: usersWithTeam, total, page, limit, totalPages: Math.ceil(total / limit) });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/admin/users/:id/withdrawal-wallet", requireAdmin, async (req, res) => {
    try {
      const userId = Number(getRouteParam(req.params.id));
      if (!Number.isSafeInteger(userId) || userId <= 0) {
        return res.status(400).json({ message: "Utilisateur invalide" });
      }
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });

      const wallets = await storage.getWallets(userId);
      const primaryWallet = wallets.find((wallet) => wallet.isDefault) ?? wallets[0] ?? null;
      return res.json(primaryWallet);
    } catch (error: any) {
      return res.status(500).json({ message: error.message || "Impossible de charger le compte de retrait" });
    }
  });

  app.put("/api/admin/users/:id/withdrawal-wallet", requireAdmin, async (req, res) => {
    try {
      const userId = Number(getRouteParam(req.params.id));
      if (!Number.isSafeInteger(userId) || userId <= 0) {
        return res.status(400).json({ message: "Utilisateur invalide" });
      }
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });

      const parsedWallet = walletSchema.safeParse(req.body);
      if (!parsedWallet.success) {
        return res.status(400).json({
          message: parsedWallet.error.issues[0]?.message || "Données du compte invalides",
        });
      }

      const data = parsedWallet.data;
      const profileCountry = user.country.trim().toUpperCase();
      if (data.country.trim().toUpperCase() !== profileCountry) {
        return res.status(400).json({ message: "Le pays du portefeuille doit correspondre au pays du compte utilisateur." });
      }

      const country = (await storage.getCountries()).find(
        (configuredCountry) => configuredCountry.code.trim().toUpperCase() === profileCountry,
      );
      if (!country) {
        return res.status(400).json({ message: "Le pays de cet utilisateur n'est pas configuré par l'administration." });
      }

      let configuredOperators: unknown = [];
      try {
        configuredOperators = JSON.parse(country.operators);
      } catch {
        configuredOperators = [];
      }
      if (
        !Array.isArray(configuredOperators) ||
        !configuredOperators.includes(data.paymentMethod)
      ) {
        return res.status(400).json({ message: "Le moyen de paiement n'est pas configuré pour ce pays." });
      }

      const wallet = await storage.createWallet({ userId, ...data });
      await storage.logAdminAction(
        req.session.userId!,
        "update_withdrawal_wallet",
        userId,
        `Compte de retrait mis à jour: ${data.paymentMethod}, numéro ${data.accountNumber}, titulaire ${data.accountName}.`,
      );
      return res.json(wallet);
    } catch (error: any) {
      return res.status(400).json({ message: error.message || "Impossible de mettre à jour le compte de retrait" });
    }
  });

  app.get("/api/admin/users/:id/team", requireAdmin, async (req, res) => {
    try {
      const userId = parseInt(getRouteParam(req.params.id));
      const team = await storage.getDetailedTeam(userId);
      res.json(team);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/admin/users/:id/fortune-wheel-spins", requireAdmin, async (req, res) => {
    try {
      const userId = Number(getRouteParam(req.params.id));
      const count = Number(req.body?.count);
      if (!Number.isSafeInteger(userId) || userId <= 0) {
        return res.status(400).json({ message: "Utilisateur invalide." });
      }
      if (!Number.isSafeInteger(count) || count < 1 || count > 1000) {
        return res.status(400).json({ message: "Le nombre de tours doit être compris entre 1 et 1 000." });
      }

      const availableSpins = await storage.grantFortuneWheelSpins(userId, count);
      if (availableSpins === undefined) {
        return res.status(404).json({ message: "Utilisateur introuvable." });
      }

      await storage.logAdminAction(
        req.session.userId!,
        "grant_fortune_wheel_spins",
        userId,
        `${count} tour(s) gratuit(s) attribué(s). Nouveau total : ${availableSpins}.`,
      );
      return res.json({ success: true, availableSpins });
    } catch (error: any) {
      return res.status(400).json({ message: error.message || "Impossible d'attribuer les tours gratuits." });
    }
  });

  app.delete("/api/admin/users/:id", requireAdmin, async (req, res) => {
    const actor = await storage.getUser(req.session.userId!);
    if (!actor?.isSuperAdmin) {
      return res.status(403).json({ message: "Suppression réservée aux super administrateurs." });
    }
    const userId = Number(getRouteParam(req.params.id));
    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(400).json({ message: "Identifiant utilisateur invalide." });
    }
    try {
      await storage.deleteUserPermanently(userId, actor.id, req.body?.confirmation);
      return res.json({ message: "Compte et données personnelles supprimés définitivement." });
    } catch (error: any) {
      console.error("User deletion failed", { userId, error: error.message });
      const allowedMessages = [
        "Suppression réservée aux super administrateurs.",
        "Utilisateur introuvable.",
        "La suppression de votre compte ou d'un super administrateur est interdite.",
        "Saisissez le numéro exact du compte pour confirmer la suppression.",
        "Un retrait est en cours de traitement. Attendez son statut final avant de supprimer ce compte.",
      ];
      return res.status(allowedMessages.includes(error.message) ? 400 : 500).json({
        message: allowedMessages.includes(error.message)
          ? error.message : "Suppression impossible. Aucune donnée n'a été supprimée.",
      });
    }
  });

  app.post("/api/admin/users/:id/:action", requireAdmin, async (req, res) => {
    try {
      const userId = parseInt(getRouteParam(req.params.id));
      const action = getRouteParam(req.params.action);
      const { value } = req.body;
      const adminUser = await storage.getUser(req.session.userId!);

      switch (action) {
        case "balance": {
          const balance = Number(value?.balance);
          if (!Number.isFinite(balance) || balance < 0) {
            return res.status(400).json({ message: "Saisissez un solde valide, positif ou nul." });
          }
          const targetUser = await storage.getUser(userId);
          if (!targetUser) return res.status(404).json({ message: "Utilisateur introuvable." });
          const previousBalance = Number(targetUser.balance || 0);
          await storage.setBalance(userId, balance);
          const delta = balance - previousBalance;
          const formatAmount = (amount: number) =>
            new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(amount);
          const changeLabel = delta > 0
            ? `Crédit de ${formatAmount(delta)} FCFA`
            : delta < 0
              ? `Diminution de ${formatAmount(Math.abs(delta))} FCFA`
              : "Solde réenregistré sans changement";
          await storage.logAdminAction(
            req.session.userId!,
            "update_balance",
            userId,
            `${changeLabel}; solde ${formatAmount(previousBalance)} → ${formatAmount(balance)} FCFA; compte ${targetUser.phone} (${targetUser.country}).`,
          );
          break;
        }
        case "password": {
          const targetUser = await storage.getUser(userId);
          if (!targetUser) return res.status(404).json({ message: "Utilisateur introuvable" });
          const saved = await resetUserPassword(
            value,
            (password) => storage.updateUser(userId, { password }),
          );
          if (!saved) {
            return res.status(400).json({ message: "Le mot de passe doit contenir entre 6 et 128 caractères." });
          }
          await storage.logAdminAction(req.session.userId!, "reset_password", userId, `Mot de passe réinitialisé`);
          break;
        }
        case "toggle-ban":
          const user1 = await storage.getUser(userId);
          await storage.updateUser(userId, { isBanned: !user1?.isBanned });
          await storage.logAdminAction(req.session.userId!, "toggle_ban", userId, `Statut banni: ${!user1?.isBanned}`);
          break;
        case "toggle-withdrawal":
          const user2 = await storage.getUser(userId);
          await storage.updateUser(userId, { isWithdrawalBlocked: !user2?.isWithdrawalBlocked });
          await storage.logAdminAction(req.session.userId!, "toggle_withdrawal", userId, `Retrait bloqué: ${!user2?.isWithdrawalBlocked}`);
          break;
        case "toggle-promoter":
          const user3 = await storage.getUser(userId);
          await storage.updateUser(userId, { isPromoter: !user3?.isPromoter, promoterSetBy: req.session.userId });
          await storage.logAdminAction(req.session.userId!, "toggle_promoter", userId, `Promoteur: ${!user3?.isPromoter}`);
          break;
        case "toggle-must-invite":
          const user4 = await storage.getUser(userId);
          await storage.updateUser(userId, { mustInviteToWithdraw: !user4?.mustInviteToWithdraw });
          await storage.logAdminAction(req.session.userId!, "toggle_must_invite", userId, `Doit inviter: ${!user4?.mustInviteToWithdraw}`);
          break;
        case "toggle-admin":
          if (!adminUser?.isSuperAdmin) {
            return res.status(403).json({ message: "Action réservée au super admin" });
          }
          const user5 = await storage.getUser(userId);
          const newAdminStatus = !user5?.isAdmin;
          await storage.updateUser(userId, { 
            isAdmin: newAdminStatus,
            adminSetBy: req.session.userId,
            adminSetAt: new Date(),
            adminPin: newAdminStatus && value ? value : null,
          });
          await storage.logAdminAction(req.session.userId!, "toggle_admin", userId, `Admin: ${newAdminStatus}`);
          break;
        case "update-admin-pin":
          if (!adminUser?.isSuperAdmin) {
            return res.status(403).json({ message: "Action réservée au super admin" });
          }
          await storage.updateUser(userId, { adminPin: value });
          await storage.logAdminAction(req.session.userId!, "update_admin_pin", userId, `PIN admin mis à jour`);
          break;
        case "toggle-password-required":
          if (!adminUser?.isSuperAdmin) {
            return res.status(403).json({ message: "Action réservée au super admin" });
          }
          await storage.updateUser(userId, { isAdminPasswordRequired: value });
          await storage.logAdminAction(req.session.userId!, "toggle_password_required", userId, `Mot de passe admin requis: ${value}`);
          break;
        case "assign-product":
          await storage.purchaseProduct(userId, value, true);
          await storage.logAdminAction(req.session.userId!, "assign_product", userId, `Produit ${value} attribué`);
          break;
        case "revoke-product":
          await storage.removeUserProduct(userId, value);
          await storage.logAdminAction(req.session.userId!, "revoke_product", userId, `Produit ${value} révoqué`);
          break;
        case "toggle-super-admin":
          if (!adminUser?.isSuperAdmin) {
            return res.status(403).json({ message: "Action réservée au super admin" });
          }
          const userSA = await storage.getUser(userId);
          const newSuperAdminStatus = !userSA?.isSuperAdmin;
          await storage.updateUser(userId, {
            isSuperAdmin: newSuperAdminStatus,
            isAdmin: newSuperAdminStatus ? true : userSA?.isAdmin,
          });
          await storage.logAdminAction(req.session.userId!, "toggle_super_admin", userId, `Super Admin: ${newSuperAdminStatus}`);
          break;
        case "toggle-banker":
          if (!adminUser?.isSuperAdmin && !adminUser?.isAdmin) {
            return res.status(403).json({ message: "Action réservée aux admins" });
          }
          const userBanker = await storage.getUser(userId);
          const newBankerStatus = !userBanker?.isBanker;
          await storage.updateUser(userId, { 
            isBanker: newBankerStatus,
            bankerSetBy: newBankerStatus ? req.session.userId : null,
          });
          await storage.logAdminAction(req.session.userId!, "toggle_banker", userId, `Bankier: ${newBankerStatus}`);
          break;
        default:
          return res.status(400).json({ message: "Action invalide" });
      }

      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/admin/products/all", requireAdmin, async (req, res) => {
    try {
      const allProducts = await storage.getAllProducts();
      const stockCounts = await storage.getProductStockCounts(allProducts.map((product) => product.id));
      res.json(allProducts.map((product) => ({
        ...product,
        stockCount: stockCounts[product.id] || 0,
      })));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/admin/users/:id/products", requireAdmin, async (req, res) => {
    try {
      const userId = parseInt(getRouteParam(req.params.id));
      const userProductsList = await storage.getAllUserProducts(userId);
      res.json(userProductsList.map(up => ({
        id: up.userProduct.id,
        productId: up.userProduct.productId,
        productName: up.product.name,
        productPrice: up.product.price,
        dailyEarnings: up.product.dailyEarnings,
        payoutMode: up.userProduct.payoutMode,
        isActive: up.userProduct.isActive,
        isRevoked: up.userProduct.isRevoked,
        purchaseDate: up.userProduct.purchaseDate,
        daysClaimed: up.product.cycleDays - up.userProduct.daysRemaining,
        totalCycle: up.product.cycleDays,
      })));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/admin/products", requireAdmin, async (req, res) => {
    try {
      const { name, price, dailyEarnings, cycleDays, imageUrl } = req.body;
      const purchaseLimitPerUser = req.body?.purchaseLimitPerUser ?? false;
      const priceInt = Number(price);
      const dailyInt = Number(dailyEarnings);
      const cycleInt = Number(cycleDays);
      if (typeof name !== "string" || name.trim().length < 2
        || !Number.isSafeInteger(priceInt) || priceInt <= 0
        || !Number.isSafeInteger(dailyInt) || dailyInt <= 0
        || !Number.isSafeInteger(cycleInt) || cycleInt <= 0
        || typeof purchaseLimitPerUser !== "boolean"
        || dailyInt * cycleInt > 2_147_483_647) {
        return res.status(400).json({ message: "Champs requis manquants" });
      }
      const product = await storage.createProduct({
        name: name.trim(),
        price: priceInt,
        dailyEarnings: dailyInt,
        cycleDays: cycleInt,
        totalReturn: dailyInt * cycleInt,
        imageUrl: imageUrl || null,
        productType: "stable",
        launchDate: null,
        launchTime: null,
        purchaseLimitPerUser,
        isFree: false,
        isActive: true,
        sortOrder: 0,
      });
      await storage.logAdminAction(req.session.userId!, "create_product", null, `Produit ${product.name} créé`);
      res.json(product);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/admin/products/bulk-activity", requireAdmin, async (req, res) => {
    try {
      const { launchDate, launchTime, products: submittedProducts } = req.body ?? {};
      if (!isValidLaunchSchedule(launchDate, launchTime)) {
        return res.status(400).json({ message: "La date et l’heure de lancement sont obligatoires et doivent être valides." });
      }
      if (!Array.isArray(submittedProducts) || submittedProducts.length < 1 || submittedProducts.length > 50) {
        return res.status(400).json({ message: "Le lot doit contenir entre 1 et 50 produits." });
      }

      const rows: Partial<Product>[] = [];
      let activitySequence = getNextActivityProductNumber(await storage.getAllProducts());
      for (const row of submittedProducts) {
        const price = Number(row?.price);
        const dailyEarnings = Number(row?.dailyEarnings);
        const cycleDays = Number(row?.cycleDays);
        const stockLimitInput = row?.stockLimit;
        const stockLimit = stockLimitInput == null || stockLimitInput === ""
          ? null
          : Number(stockLimitInput);
        const purchaseLimitPerUser = row?.purchaseLimitPerUser ?? false;
        if (!Number.isSafeInteger(price) || price <= 0
          || !Number.isSafeInteger(dailyEarnings) || dailyEarnings <= 0
          || !Number.isSafeInteger(cycleDays) || cycleDays <= 0
          || typeof purchaseLimitPerUser !== "boolean"
          || (stockLimit !== null && (!Number.isSafeInteger(stockLimit) || stockLimit <= 0 || stockLimit > 2_147_483_647))
          || dailyEarnings * cycleDays > 2_147_483_647) {
          return res.status(400).json({ message: "Chaque produit doit avoir un prix, un gain journalier et une durée valides. La limite de places doit être un entier positif." });
        }

        rows.push({
          name: formatActivityProductName(activitySequence++),
          price,
          dailyEarnings,
          cycleDays,
          totalReturn: dailyEarnings * cycleDays,
          imageUrl: null,
          productType: "activity",
          launchDate,
          launchTime,
          stockLimit,
          purchaseLimitPerUser,
          isFree: false,
          isActive: true,
          sortOrder: 0,
        });
      }

      const createdProducts = await storage.createProducts(rows);
      await storage.logAdminAction(
        req.session.userId!,
        "create_activity_products",
        null,
        `${createdProducts.length} produit(s) d’activité créé(s), lancement local prévu le ${launchDate} à ${launchTime}`,
      );
      res.json(createdProducts);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/admin/products/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(getRouteParam(req.params.id));
      const existing = await storage.getProduct(id);
      if (!existing) return res.status(404).json({ message: "Produit non trouvé" });

      const body = req.body ?? {};
      const update: Partial<Product> = {};
      if (body.name !== undefined) {
        if (existing.productType === "activity") {
          if (typeof body.name !== "string" || body.name.trim() !== existing.name) {
            return res.status(400).json({ message: "Le nom des produits d’activité est attribué automatiquement." });
          }
        } else if (typeof body.name !== "string" || body.name.trim().length < 2) {
          return res.status(400).json({ message: "Le nom du produit est invalide." });
        } else {
          update.name = body.name.trim();
        }
      }
      for (const field of ["price", "dailyEarnings", "cycleDays"] as const) {
        if (body[field] === undefined) continue;
        const value = Number(body[field]);
        if (!Number.isSafeInteger(value) || value <= 0) {
          return res.status(400).json({ message: "Le prix, le gain journalier et la durée doivent être des nombres entiers positifs." });
        }
        update[field] = value;
      }
      if (body.imageUrl !== undefined) {
        if (body.imageUrl !== null && typeof body.imageUrl !== "string") {
          return res.status(400).json({ message: "L’image du produit est invalide." });
        }
        update.imageUrl = typeof body.imageUrl === "string" && body.imageUrl.trim() ? body.imageUrl.trim() : null;
      }
      if (body.stockLimit !== undefined) {
        if (existing.productType !== "activity") {
          return res.status(400).json({ message: "La limite de places s’applique uniquement aux produits d’activité." });
        }
        if (body.stockLimit === null || body.stockLimit === "") {
          update.stockLimit = null;
        } else {
          const stockLimit = Number(body.stockLimit);
          if (!Number.isSafeInteger(stockLimit) || stockLimit <= 0 || stockLimit > 2_147_483_647) {
            return res.status(400).json({ message: "La limite de places doit être un entier positif." });
          }
          update.stockLimit = stockLimit;
        }
      }
      if (body.purchaseLimitPerUser !== undefined) {
        if (typeof body.purchaseLimitPerUser !== "boolean") {
          return res.status(400).json({ message: "La limite d’achat par utilisateur est invalide." });
        }
        if (body.purchaseLimitPerUser && existing.isFree) {
          return res.status(400).json({ message: "La limite d’achat ne s’applique qu’aux produits payants." });
        }
        update.purchaseLimitPerUser = body.purchaseLimitPerUser;
      }
      if (body.isActive !== undefined) {
        if (typeof body.isActive !== "boolean") return res.status(400).json({ message: "État du produit invalide." });
        update.isActive = body.isActive;
      }
      if (body.launchDate !== undefined || body.launchTime !== undefined) {
        if (existing.productType !== "activity") {
          return res.status(400).json({ message: "Seuls les produits d’activité ont une date de lancement." });
        }
        const launchDate = body.launchDate ?? existing.launchDate;
        const launchTime = body.launchTime ?? existing.launchTime;
        if (!isValidLaunchSchedule(launchDate, launchTime)) {
          return res.status(400).json({ message: "La date et l’heure de lancement sont invalides." });
        }
        update.launchDate = launchDate;
        update.launchTime = launchTime;
      }
      const nextDailyEarnings = update.dailyEarnings ?? existing.dailyEarnings;
      const nextCycleDays = update.cycleDays ?? existing.cycleDays;
      if (nextDailyEarnings * nextCycleDays > 2_147_483_647) {
        return res.status(400).json({ message: "Le gain total dépasse la limite autorisée." });
      }
      if (update.dailyEarnings !== undefined || update.cycleDays !== undefined) {
        update.totalReturn = nextDailyEarnings * nextCycleDays;
      }

      const product = await storage.updateProduct(id, update);
      await storage.logAdminAction(req.session.userId!, "update_product", null, `Produit ${product.id} modifié`);
      res.json(product);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/admin/products/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(getRouteParam(req.params.id));
      const result = await storage.deleteProduct(id);
      await storage.logAdminAction(
        req.session.userId!,
        "delete_product",
        null,
        result.archived
          ? `Produit ${id} retiré du catalogue, historique conservé`
          : `Produit ${id} supprimé`,
      );
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/admin/channels", requireAdmin, async (req, res) => {
    try {
      const channels = await storage.getPaymentChannels();
      res.json(channels);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/admin/channels", requireAdmin, async (req, res) => {
    try {
      const channel = await storage.createPaymentChannel({
        ...req.body,
        modifiedBy: req.session.userId,
      });
      await storage.logAdminAction(req.session.userId!, "create_channel", null, `Canal ${channel.name} créé`);
      res.json(channel);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/admin/channels/:id", requireAdmin, async (req, res) => {
    try {
      const channel = await storage.updatePaymentChannel(parseInt(getRouteParam(req.params.id)), {
        ...req.body,
        modifiedBy: req.session.userId,
      });
      await storage.logAdminAction(req.session.userId!, "update_channel", null, `Canal ${channel.name} modifié`);
      res.json(channel);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/admin/channels/:id", requireAdmin, async (req, res) => {
    try {
      await storage.deletePaymentChannel(parseInt(getRouteParam(req.params.id)));
      await storage.logAdminAction(req.session.userId!, "delete_channel", null, `Canal supprimé`);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/admin/audit-logs", requireAdmin, async (req, res) => {
    try {
      const admin = await storage.getUser(req.session.userId!);
      if (!admin?.isSuperAdmin) {
        return res.status(403).json({ message: "Journal réservé au super administrateur." });
      }

      const parsedLimit = Number.parseInt(String(req.query.limit || "50"), 10);
      const parsedOffset = Number.parseInt(String(req.query.offset || "0"), 10);
      const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 100) : 50;
      const offset = Number.isFinite(parsedOffset) ? Math.min(Math.max(parsedOffset, 0), 1_000_000) : 0;
      const search = String(req.query.search || "").trim().slice(0, 100);
      const page = await storage.getNonSuperAdminAuditLogs(limit, offset, search);
      return res.json({ ...page, limit, offset });
    } catch (error: any) {
      console.error("[admin-audit] journal query failed:", error?.message || error);
      return res.status(500).json({ message: "Impossible de charger le journal d’administration." });
    }
  });

  app.get("/api/admin/settings", requireAdmin, async (req, res) => {
    try {
      const settings = await storage.getSettings();
      res.json(adminSettings(settings));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/admin/team-bonus/preview", requireAdmin, async (req, res) => {
    try {
      const adminUser = await storage.getUser(req.session.userId!);
      if (!adminUser?.isSuperAdmin) {
        return res.status(403).json({ message: "Seul un super administrateur peut préparer le versement du bonus d’équipe." });
      }
      const settings = await storage.getSettings();
      const day = settings.teamBonusDay || "tuesday";
      const percent = Number(settings.teamBonusPercent || "5");
      if (!WEEKLY_TEAM_BONUS_DAYS.includes(day as WeeklyTeamBonusDay)) {
        return res.status(400).json({ message: "Le jour du bonus d’équipe est invalide." });
      }
      if (!Number.isFinite(percent) || percent < 0.01 || percent > 100) {
        return res.status(400).json({ message: "Le pourcentage du bonus d’équipe doit être compris entre 0,01 % et 100 %." });
      }
      return res.json(await storage.previewWeeklyTeamBonus(percent, day as WeeklyTeamBonusDay));
    } catch (error: any) {
      console.error("[weekly-team-bonus] preview failed:", error?.message || error);
      return res.status(400).json({ message: error.message || "Impossible de calculer le bonus d’équipe." });
    }
  });

  app.post("/api/admin/team-bonus/confirm", requireAdmin, async (req, res) => {
    try {
      const adminUser = await storage.getUser(req.session.userId!);
      if (!adminUser?.isSuperAdmin) {
        return res.status(403).json({ message: "Seul un super administrateur peut déclencher le versement du bonus d’équipe." });
      }
      const periodStart = String(req.body?.periodStart || "");
      const periodEnd = String(req.body?.periodEnd || "");
      const snapshotHash = String(req.body?.snapshotHash || "");
      if (
        !Number.isFinite(new Date(periodStart).getTime()) ||
        !Number.isFinite(new Date(periodEnd).getTime()) ||
        !/^[a-f0-9]{64}$/i.test(snapshotHash)
      ) {
        return res.status(400).json({ message: "Les données de confirmation du bonus d’équipe sont invalides." });
      }
      const settings = await storage.getSettings();
      const day = settings.teamBonusDay || "tuesday";
      const percent = Number(settings.teamBonusPercent || "5");
      if (!WEEKLY_TEAM_BONUS_DAYS.includes(day as WeeklyTeamBonusDay)) {
        return res.status(400).json({ message: "Le jour du bonus d’équipe est invalide." });
      }
      const result = await storage.confirmWeeklyTeamBonus({
        periodStart,
        periodEnd,
        day: day as WeeklyTeamBonusDay,
        percent,
        snapshotHash,
      }, adminUser.id);
      return res.json({
        success: true,
        recipientCount: result.recipientCount,
        totalInvestment: result.totalInvestment,
        totalBonus: result.totalBonus,
        periodStart: result.periodStart,
        periodEnd: result.periodEnd,
      });
    } catch (error: any) {
      const status = error?.code === "TEAM_BONUS_CONFLICT" ? 409
        : error?.code === "TEAM_BONUS_WRONG_DAY" ? 403
          : 400;
      console.error("[weekly-team-bonus] confirmation failed:", error?.message || error);
      return res.status(status).json({ message: error.message || "Impossible de verser le bonus d’équipe." });
    }
  });

  app.get("/api/admin/drimpay/balance/:country", requireAdmin, async (req, res) => {
    const country = getRouteParam(req.params.country).trim().toUpperCase();
    try {
      if (!isDrimPayConfigured()) {
        return res.status(503).json({ message: "DrimPay n'est pas configuré sur le serveur" });
      }
      if (!isDrimPayCountry(country)) {
        return res.status(400).json({ message: "Pays non pris en charge par DrimPay" });
      }
      const result = unwrapDrimPayResponse(await drimPayGetBalance(country));
      if (result.balance === undefined || result.balance === null) {
        return res.status(502).json({ message: "DrimPay n'a pas retourné le solde du portefeuille." });
      }
      return res.json({
        country,
        balance: result.balance,
        currency: result.currency || "",
        active: result.active === true,
      });
    } catch (error: any) {
      console.error("[drimpay] balance error:", error?.message || error);
      return res.status(502).json({ message: error.message || "Impossible de consulter le solde DrimPay" });
    }
  });

  app.get("/api/admin/clapay/balance/:country", requireAdmin, async (req, res) => {
    const country = getRouteParam(req.params.country).trim().toUpperCase();
    try {
      if (!isClapayConfigured()) {
        return res.status(503).json({ message: "Clapay n'est pas configuré sur le serveur." });
      }
      if (!isClapayCountry(country)) {
        return res.status(400).json({ message: "Pays non pris en charge par Clapay." });
      }
      const settings = await storage.getSettings();
      const allowedCountries = [
        ...(settings.clapayPayinCountries || "").split(","),
        ...(settings.clapayPayoutCountries || "").split(","),
      ].map((code) => code.trim().toUpperCase()).filter(Boolean);
      if (!allowedCountries.includes(country)) {
        return res.status(403).json({ message: "Ajoutez ce pays aux pays autorisés de Clapay avant de consulter son solde." });
      }
      const result = unwrapClapayResponse(await clapayGetBalance(country));
      const balance = result.balance ?? result.potentialBalance;
      if (balance === undefined || balance === null) {
        return res.status(502).json({ message: "Clapay n'a pas retourné le solde de ce portefeuille." });
      }
      return res.json({
        country,
        balance,
        currency: result.currency || "",
        deposit: result.deposit ?? null,
        withdrawal: result.withdrawal ?? null,
        possibleWithdrawal: result.possibleWithdrawal ?? null,
        updatedAt: result.update ?? null,
      });
    } catch (error: any) {
      console.error("[clapay] balance error:", error?.message || error);
      return res.status(502).json({ message: error.message || "Impossible de consulter le solde Clapay." });
    }
  });

  app.get("/api/admin/inpay/balance/:country", requireAdmin, async (req, res) => {
    const country = String(req.params.country).trim().toUpperCase();
    try {
      const settings = await storage.getSettings();
      if (!isInpayConfigured(country, settings)) {
        return res.status(400).json({ message: `InPay n'est pas configuré pour ${country}` });
      }
      const account = getInpayAccount(country, settings);
      const balance = await inpayGetBalance({
        merchantId: account.merchantId,
        apiKey: account.apiKey,
      });
      res.json({ country, name: inpayGetCountryName(country), balance });
    } catch (error: any) {
      void sendTelegramInpayError({
        operation: "Consultation du solde",
        error,
        country,
      }).catch((notificationError) => {
        console.error("[telegram] InPay balance error notification failed:", notificationError.message);
      });
      console.error("[inpay] balance error:", error);
      res.status(502).json({ message: error.message || "Impossible de consulter le solde InPay" });
    }
  });

  app.get("/api/admin/blocked-ips", requireAdmin, async (_req, res) => {
    try {
      res.json(await getCachedBlockedIps());
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/admin/blocked-ips", requireAdmin, async (req, res) => {
    try {
      const ip = String(req.body?.ip || "").trim();
      const net = await import("net");
      if (!net.isIP(ip)) return res.status(400).json({ message: "Adresse IP invalide" });
      const blockedIps = [...await getCachedBlockedIps()];
      if (!blockedIps.includes(ip)) {
        blockedIps.push(ip);
        await storage.setSetting("blockedIps", JSON.stringify(blockedIps), req.session.userId);
        updateBlockedIpsCache(blockedIps);
      }
      await storage.logAdminAction(req.session.userId!, "block_ip", null, `Adresse IP bloquée: ${ip}`);
      res.json({ success: true, ip });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/admin/blocked-ips/:ip", requireAdmin, async (req, res) => {
    try {
      const ip = decodeURIComponent(getRouteParam(req.params.ip));
      const blockedIps = await getCachedBlockedIps();
      const nextIps = blockedIps.filter((value) => value !== ip);
      await storage.setSetting("blockedIps", JSON.stringify(nextIps), req.session.userId);
      updateBlockedIpsCache(nextIps);
      await storage.logAdminAction(req.session.userId!, "unblock_ip", null, `Adresse IP débloquée: ${ip}`);
      res.json({ success: true, ip });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/admin/announcements", requireAdmin, async (_req, res) => {
    try {
      const announcements = parseAnnouncementPosts(await storage.getSetting("accountAnnouncements"));
      res.json(announcements);
    } catch {
      res.status(500).json({ message: "Impossible de charger les annonces enregistrées." });
    }
  });

  app.post("/api/admin/announcements", requireAdmin, async (req, res) => {
    try {
      const validation = validateAnnouncementDraft(req.body);
      if (!validation.valid) return res.status(400).json({ message: validation.error });

      const announcements = parseAnnouncementPosts(await storage.getSetting("accountAnnouncements"));
      if (announcements.length >= MAX_ANNOUNCEMENTS) {
        return res.status(400).json({ message: `La liste est limitée à ${MAX_ANNOUNCEMENTS} annonces. Supprimez-en une avant d’en publier une autre.` });
      }

      const now = new Date().toISOString();
      const announcement = {
        id: randomUUID(),
        ...validation.draft,
        createdAt: now,
        updatedAt: now,
      };
      const nextAnnouncements = [announcement, ...announcements];
      const serialized = JSON.stringify(nextAnnouncements);
      if (serialized.length > MAX_ANNOUNCEMENTS_STORAGE_LENGTH) {
        return res.status(400).json({ message: "Les images enregistrées occupent trop d’espace. Réduisez une image ou supprimez une ancienne annonce." });
      }

      await storage.setSetting("accountAnnouncements", serialized, req.session.userId);
      await storage.logAdminAction(req.session.userId!, "create_announcement", null, `Annonce publiée (${announcement.id})`);
      res.status(201).json(announcement);
    } catch {
      res.status(500).json({ message: "Impossible de publier l’annonce." });
    }
  });

  app.put("/api/admin/announcements/:id", requireAdmin, async (req, res) => {
    try {
      const id = getRouteParam(req.params.id);
      const validation = validateAnnouncementDraft(req.body);
      if (!validation.valid) return res.status(400).json({ message: validation.error });

      const announcements = parseAnnouncementPosts(await storage.getSetting("accountAnnouncements"));
      const current = announcements.find((announcement) => announcement.id === id);
      if (!current) return res.status(404).json({ message: "Cette annonce est introuvable." });

      const updated = {
        ...current,
        ...validation.draft,
        updatedAt: new Date().toISOString(),
      };
      const nextAnnouncements = announcements.map((announcement) =>
        announcement.id === id ? updated : announcement,
      );
      const serialized = JSON.stringify(nextAnnouncements);
      if (serialized.length > MAX_ANNOUNCEMENTS_STORAGE_LENGTH) {
        return res.status(400).json({ message: "Les images enregistrées occupent trop d’espace. Réduisez une image ou supprimez une ancienne annonce." });
      }

      await storage.setSetting("accountAnnouncements", serialized, req.session.userId);
      await storage.logAdminAction(req.session.userId!, "update_announcement", null, `Annonce modifiée (${id})`);
      res.json(updated);
    } catch {
      res.status(500).json({ message: "Impossible d’enregistrer les modifications." });
    }
  });

  app.delete("/api/admin/announcements/:id", requireAdmin, async (req, res) => {
    try {
      const id = getRouteParam(req.params.id);
      const announcements = parseAnnouncementPosts(await storage.getSetting("accountAnnouncements"));
      if (!announcements.some((announcement) => announcement.id === id)) {
        return res.status(404).json({ message: "Cette annonce est introuvable." });
      }

      const nextAnnouncements = announcements.filter((announcement) => announcement.id !== id);
      await storage.setSetting("accountAnnouncements", JSON.stringify(nextAnnouncements), req.session.userId);
      await storage.logAdminAction(req.session.userId!, "delete_announcement", null, `Annonce supprimée (${id})`);
      res.json({ success: true, id });
    } catch {
      res.status(500).json({ message: "Impossible de supprimer l’annonce." });
    }
  });

  app.post("/api/admin/settings", requireAdmin, async (req, res) => {
    try {
      const ppayProsCountryConfirmations = {
        ppayprosPayinCiConfirmed: "Pay-in Côte d’Ivoire",
        ppayprosPayoutTgConfirmed: "Togo",
        ppayprosPayoutCiConfirmed: "Payout Côte d’Ivoire",
      } as const;
      type PpayProsCountryConfirmationKey = keyof typeof ppayProsCountryConfirmations;
      const normalizedPpayProsConfirmations: Partial<Record<PpayProsCountryConfirmationKey, string>> = {};
      const [adminUser, currentSettings] = await Promise.all([
        storage.getUser(req.session.userId!),
        storage.getSettings(),
      ]);
      const depositBonusKeys = ["depositBonusEnabled", "depositBonusDay", "depositBonusPercent"] as const;
      const normalizedDepositBonusSettings: Partial<Record<(typeof depositBonusKeys)[number], string>> = {};
      const teamBonusKeys = ["teamBonusDay", "teamBonusPercent"] as const;
      const normalizedTeamBonusSettings: Partial<Record<(typeof teamBonusKeys)[number], string>> = {};
      const popupContentKeys = ["popupMessage", "popupImage"] as const;
      const normalizedPopupContentSettings: Partial<Record<(typeof popupContentKeys)[number], string>> = {};
      const globalWithdrawalKeys = ["disableAllWithdrawals", "withdrawalBlockReason"] as const;
      const normalizedGlobalWithdrawalSettings: Partial<Record<(typeof globalWithdrawalKeys)[number], string>> = {};
      let normalizedDisableSundayWithdrawals: string | undefined;
      if (Object.prototype.hasOwnProperty.call(req.body || {}, "disableSundayWithdrawals")) {
        const requestedValue = req.body?.disableSundayWithdrawals;
        if (requestedValue === true || requestedValue === "true") {
          normalizedDisableSundayWithdrawals = "true";
        } else if (requestedValue === false || requestedValue === "false") {
          normalizedDisableSundayWithdrawals = "false";
        } else {
          return res.status(400).json({ message: "Le réglage des retraits du dimanche est invalide." });
        }
      }
      if (globalWithdrawalKeys.some((key) => Object.prototype.hasOwnProperty.call(req.body || {}, key))) {
        if (!adminUser?.isSuperAdmin) {
          return res.status(403).json({ message: "Seul un super administrateur peut suspendre tous les retraits." });
        }
        const requestedEnabled = req.body?.disableAllWithdrawals ?? currentSettings.disableAllWithdrawals ?? "false";
        const normalizedEnabled = requestedEnabled === true || requestedEnabled === "true"
          ? "true"
          : requestedEnabled === false || requestedEnabled === "false"
            ? "false"
            : null;
        if (normalizedEnabled === null) {
          return res.status(400).json({ message: "Le statut de suspension des retraits est invalide." });
        }
        const requestedReason = req.body?.withdrawalBlockReason;
        const reason = requestedReason === undefined
          ? (currentSettings.withdrawalBlockReason || "").trim()
          : typeof requestedReason === "string"
            ? requestedReason.trim()
            : null;
        if (reason === null || reason.length > 300) {
          return res.status(400).json({ message: "Le motif de suspension doit contenir au maximum 300 caractères." });
        }
        if (normalizedEnabled === "true" && !reason) {
          return res.status(400).json({ message: "Saisissez le motif qui sera affiché aux utilisateurs." });
        }
        normalizedGlobalWithdrawalSettings.disableAllWithdrawals = normalizedEnabled;
        normalizedGlobalWithdrawalSettings.withdrawalBlockReason = reason;
      }
      if (popupContentKeys.some((key) => Object.prototype.hasOwnProperty.call(req.body || {}, key))) {
        if (!adminUser?.isSuperAdmin) {
          return res.status(403).json({ message: "Seul un super administrateur peut modifier le contenu du popup." });
        }
        const popupContent = validateHomePopupContent(
          req.body?.popupMessage ?? currentSettings.popupMessage ?? "",
          req.body?.popupImage ?? currentSettings.popupImage ?? "",
        );
        if (!popupContent.valid) {
          return res.status(400).json({ message: popupContent.error });
        }
        normalizedPopupContentSettings.popupMessage = popupContent.message;
        normalizedPopupContentSettings.popupImage = popupContent.image;
      }
      if (depositBonusKeys.some((key) => Object.prototype.hasOwnProperty.call(req.body || {}, key))) {
        if (!adminUser?.isSuperAdmin) {
          return res.status(403).json({ message: "Seul un super administrateur peut configurer le bonus de recharge." });
        }
        const enabledValue = req.body?.depositBonusEnabled ?? currentSettings.depositBonusEnabled ?? "false";
        const normalizedEnabled = enabledValue === true || enabledValue === "true"
          ? "true"
          : enabledValue === false || enabledValue === "false"
            ? "false"
            : null;
        const dayValue = String(req.body?.depositBonusDay ?? currentSettings.depositBonusDay ?? "monday");
        const percentValue = Number(req.body?.depositBonusPercent ?? currentSettings.depositBonusPercent ?? "5");
        if (normalizedEnabled === null) {
          return res.status(400).json({ message: "Le statut du bonus de recharge est invalide." });
        }
        if (!DEPOSIT_BONUS_DAYS.includes(dayValue as DepositBonusDay)) {
          return res.status(400).json({ message: "Le jour du bonus de recharge est invalide." });
        }
        if (!Number.isFinite(percentValue) || percentValue < 0.01 || percentValue > 100) {
          return res.status(400).json({ message: "Le pourcentage doit être compris entre 0,01 % et 100 %." });
        }
        normalizedDepositBonusSettings.depositBonusEnabled = normalizedEnabled;
        normalizedDepositBonusSettings.depositBonusDay = dayValue;
        normalizedDepositBonusSettings.depositBonusPercent = String(percentValue);
      }
      if (teamBonusKeys.some((key) => Object.prototype.hasOwnProperty.call(req.body || {}, key))) {
        if (!adminUser?.isSuperAdmin) {
          return res.status(403).json({ message: "Seul un super administrateur peut configurer le bonus d’équipe." });
        }
        const dayValue = String(req.body?.teamBonusDay ?? currentSettings.teamBonusDay ?? "tuesday");
        const percentValue = Number(req.body?.teamBonusPercent ?? currentSettings.teamBonusPercent ?? "5");
        if (!WEEKLY_TEAM_BONUS_DAYS.includes(dayValue as WeeklyTeamBonusDay)) {
          return res.status(400).json({ message: "Le jour du bonus d’équipe est invalide." });
        }
        if (!Number.isFinite(percentValue) || percentValue < 0.01 || percentValue > 100) {
          return res.status(400).json({ message: "Le pourcentage du bonus d’équipe doit être compris entre 0,01 % et 100 %." });
        }
        normalizedTeamBonusSettings.teamBonusDay = dayValue;
        normalizedTeamBonusSettings.teamBonusPercent = String(percentValue);
      }
      for (const key of Object.keys(ppayProsCountryConfirmations) as PpayProsCountryConfirmationKey[]) {
        const requestedValue = req.body?.[key];
        if (requestedValue === undefined) continue;
        const normalizedValue =
          requestedValue === true || requestedValue === "true" ? "true"
            : requestedValue === false || requestedValue === "false" ? "false"
              : null;
        if (normalizedValue === null) {
          return res.status(400).json({
            message: `Valeur de confirmation PPayPros ${ppayProsCountryConfirmations[key]} invalide.`,
          });
        }
        const currentValue = currentSettings[key] ?? "false";
        if (!canAdminUpdatePpayProsCountryConfirmation(
          Boolean(adminUser?.isSuperAdmin),
          currentValue,
          normalizedValue,
        )) {
          return res.status(403).json({
            message: `Seul un super administrateur peut modifier la confirmation PPayPros ${ppayProsCountryConfirmations[key]}.`,
          });
        }
        normalizedPpayProsConfirmations[key] = normalizedValue;
      }

      const entries = Object.entries(req.body);
      for (const [key, value] of entries) {
        if (!ADMIN_SETTING_KEYS.has(key)) continue;
        if (SENSITIVE_SETTING_KEYS.has(key) && (value === "" || value === MASKED_SETTING_VALUE)) continue;
        const storedValue = Object.prototype.hasOwnProperty.call(normalizedPpayProsConfirmations, key)
          ? normalizedPpayProsConfirmations[key as PpayProsCountryConfirmationKey]!
          : Object.prototype.hasOwnProperty.call(normalizedDepositBonusSettings, key)
            ? normalizedDepositBonusSettings[key as (typeof depositBonusKeys)[number]]!
            : Object.prototype.hasOwnProperty.call(normalizedTeamBonusSettings, key)
              ? normalizedTeamBonusSettings[key as (typeof teamBonusKeys)[number]]!
              : Object.prototype.hasOwnProperty.call(normalizedPopupContentSettings, key)
                ? normalizedPopupContentSettings[key as (typeof popupContentKeys)[number]]!
              : Object.prototype.hasOwnProperty.call(normalizedGlobalWithdrawalSettings, key)
                ? normalizedGlobalWithdrawalSettings[key as (typeof globalWithdrawalKeys)[number]]!
            : key === "disableSundayWithdrawals" && normalizedDisableSundayWithdrawals !== undefined
              ? normalizedDisableSundayWithdrawals
              : value as string;
        await storage.setSetting(key, storedValue, req.session.userId);
      }
      await storage.logAdminAction(req.session.userId!, "update_settings", null, `Paramètres modifiés`);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Reset stats route (Super Admin only)
  app.post("/api/admin/reset-stats", requireAdmin, async (req, res) => {
    try {
      const adminUser = await storage.getUser(req.session.userId!);
      if (!adminUser?.isSuperAdmin) {
        return res.status(403).json({ message: "Action réservée au super admin" });
      }

      await storage.resetStats();
      await storage.logAdminAction(req.session.userId!, "reset_stats", null, "Réinitialisation des statistiques de la plateforme");
      res.json({ success: true, message: "Statistiques réinitialisées" });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Gift Codes Routes
  app.get("/api/admin/gift-codes", requireAdmin, async (req, res) => {
    try {
      const codes = await storage.getAllGiftCodes();
      res.json(codes);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  const createGiftCodeSchema = z.object({
    code: z.string().min(1, "Le code est requis"),
    amount: z.number().positive("Le montant doit etre positif").or(z.string().transform(Number)),
    maxUses: z.number().int().positive("Le nombre d'utilisations doit etre positif"),
    expiresAt: z.string().refine((val) => !isNaN(Date.parse(val)), "Date d'expiration invalide"),
  });

  app.post("/api/admin/gift-codes", requireAdmin, async (req, res) => {
    try {
      const parseResult = createGiftCodeSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ message: parseResult.error.issues[0]?.message || "Donnees invalides" });
      }

      const { code, amount, maxUses, expiresAt } = parseResult.data;

      const existingCode = await storage.getGiftCodeByCode(code);
      if (existingCode) {
        return res.status(400).json({ message: "Ce code existe deja" });
      }

      const giftCode = await storage.createGiftCode({
        code,
        amount: amount.toString(),
        maxUses,
        expiresAt: new Date(expiresAt),
        createdBy: req.session.userId!,
      });

      await storage.logAdminAction(req.session.userId!, "create_gift_code", null, `Code cadeau cree: ${code} - ${amount} FCFA`);
      res.json(giftCode);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/admin/gift-codes/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(getRouteParam(req.params.id));
      await storage.deleteGiftCode(id);
      await storage.logAdminAction(req.session.userId!, "delete_gift_code", null, `Code cadeau supprimé: #${id}`);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  const claimGiftCodeSchema = z.object({
    code: z.string().min(1, "Le code est requis"),
  });

  app.post("/api/gift-codes/claim", requireAuth, async (req, res) => {
    try {
      const parseResult = claimGiftCodeSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ message: parseResult.error.issues[0]?.message || "Le code est requis" });
      }

      const code = parseResult.data.code.trim().toUpperCase();
      const userId = req.session.userId!;

      const giftCode = await storage.getGiftCodeByCode(code);
      if (!giftCode) {
        return res.status(404).json({ message: "Code invalide" });
      }

      if (!giftCode.isActive) {
        return res.status(400).json({ message: "Ce code n'est plus actif" });
      }

      if (new Date() > new Date(giftCode.expiresAt)) {
        return res.status(400).json({ message: "Ce code a expiré" });
      }

      if (giftCode.currentUses >= giftCode.maxUses) {
        return res.status(400).json({ message: "Ce code a atteint sa limite d'utilisation" });
      }

      const hasClaimed = await storage.hasUserClaimedGiftCode(userId, giftCode.id);
      if (hasClaimed) {
        return res.status(400).json({ message: "Vous avez déjà utilisé ce code" });
      }

      await storage.claimGiftCode(userId, giftCode.id, parseFloat(giftCode.amount));
      
      res.json({ 
        success: true, 
        message: `Félicitations! Vous avez reçu ${parseFloat(giftCode.amount).toLocaleString()} FCFA`,
        amount: parseFloat(giftCode.amount)
      });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Countries routes (public)
  app.get("/api/countries", async (req, res) => {
    try {
      const activeCountries = await storage.getActiveCountries();
      res.json(activeCountries);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/deposit/provider/:country", requireAuth, async (req, res) => {
    try {
      const country = getRouteParam(req.params.country).toUpperCase();
      const active = await storage.getActiveCountries();
      if (!active.some(c => c.code.toUpperCase() === country)) {
        return res.status(404).json({ message: "Pays indisponible" });
      }
      const settings = await storage.getSettings();
      const enabledCodes = (value: string | undefined) =>
        (value || "").split(",").map(code => code.trim().toUpperCase()).filter(Boolean);
      const ashtechCountries = enabledCodes(settings.ashtechCountries);
      const providers: Array<{ provider: "ashtech" | "sendavapay" | "drimpay" | "clapay"; name: string }> = [];
      if (settings.ashtechEnabled === "true" && ashtechCountries.includes(country)) {
        providers.push({ provider: "ashtech", name: settings.ashtechChannelName || "AshtechPay" });
      }
      if (settings.sendavapayEnabled === "true") {
        providers.push({ provider: "sendavapay", name: settings.sendavapayChannelName || "SendavaPay" });
      }
      if (
        isDrimPayConfigured() &&
        isDrimPayWebhookConfigured() &&
        isDrimPayCountryEnabled(settings, "Payin", country)
      ) {
        providers.push({ provider: "drimpay", name: "DrimPay" });
      }
      if (
        isClapayConfigured() &&
        isClapayWebhookConfigured() &&
        isClapayCountryEnabled(settings, "Payin", country)
      ) {
        providers.unshift({ provider: "clapay", name: "Clapay" });
      }
      if (providers.length > 0) {
        return res.json({ ...providers[0], providers });
      }
      return res.json({ providers: [] });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Admin country routes
  app.get("/api/admin/countries", requireAdmin, async (req, res) => {
    try {
      const allCountries = await storage.getCountries();
      res.json(allCountries);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/admin/countries", requireAdmin, async (req, res) => {
    try {
      const { code, name, currency, phonePrefix, operators, isActive } = req.body;
      if (!code || !name || !currency || !phonePrefix) {
        return res.status(400).json({ message: "Code, nom, devise et indicatif sont requis" });
      }
      const country = await storage.createCountry({
        code: code.toUpperCase(),
        name,
        currency,
        phonePrefix,
        operators: operators || "[]",
        isActive: isActive !== undefined ? isActive : true,
      });
      res.json(country);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.put("/api/admin/countries/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(getRouteParam(req.params.id));
      const { code, name, currency, phonePrefix, operators, isActive } = req.body;
      const updateData: any = {};
      if (name !== undefined) updateData.name = name;
      if (currency !== undefined) updateData.currency = currency;
      if (phonePrefix !== undefined) updateData.phonePrefix = phonePrefix;
      if (operators !== undefined) updateData.operators = operators;
      if (isActive !== undefined) updateData.isActive = isActive;
      const country = await storage.updateCountry(id, updateData);
      res.json(country);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/admin/countries/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(getRouteParam(req.params.id));
      await storage.deleteCountry(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // ==================== BANKER ROUTES ====================
  // Accessible to both admins and bankers

  app.get("/api/banker/deposits", requireBanker, async (req, res) => {
    try {
      const deposits = await storage.getDeposits();
      res.json(deposits.map(sanitizeDepositReview));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/banker/withdrawals", requireBanker, async (req, res) => {
    try {
      const withdrawals = await storage.getWithdrawals();
      res.json(withdrawals.map(sanitizeWithdrawalReview));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/banker/users", requireBanker, async (req, res) => {
    try {
      const search = String(req.query.search || "").trim().slice(0, 80);
      if (search.length < 2) {
        return res.status(400).json({ message: "Saisissez au moins deux caractères pour rechercher un utilisateur." });
      }
      const parsedPage = Number.parseInt(String(req.query.page || "1"), 10);
      const page = Number.isFinite(parsedPage) ? Math.min(Math.max(parsedPage, 1), 1_000_000) : 1;
      const limit = 30;
      const result = await storage.searchBankerUsers(search, limit, (page - 1) * limit);
      return res.json({
        ...result,
        page,
        limit,
        totalPages: Math.ceil(result.total / limit),
      });
    } catch (error: any) {
      console.error("Banker user search failed:", error);
      return res.status(500).json({ message: "Impossible de rechercher les utilisateurs pour le moment." });
    }
  });

  app.post("/api/banker/deposits/:id/approve", requireBanker, async (req, res) => {
    try {
      const deposit = await creditApprovedDeposit(
        parseInt(getRouteParam(req.params.id)),
        "Dépôt validé par banquier",
        req.session.userId!,
      );
      if (!deposit) return res.status(409).json({ message: "Ce dépôt a déjà été traité." });
      await storage.logAdminAction(
        req.session.userId!,
        "approve_deposit",
        deposit.userId,
        `Dépôt ${deposit.id} approuvé: ${deposit.amount} FCFA; compte de paiement ${deposit.accountNumber || "non renseigné"}; opérateur ${deposit.paymentMethod || deposit.channelName || "non renseigné"}.`,
      );
      res.json(sanitizeDepositForClient(deposit));
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/banker/deposits/:id/reject", requireBanker, async (req, res) => {
    try {
      const deposit = await storage.claimDepositRejection(
        parseInt(getRouteParam(req.params.id)),
        { processedBy: req.session.userId!, clearScreenshot: true },
      );
      if (!deposit) return res.status(409).json({ message: "Ce dépôt a déjà été traité." });
      await storage.logAdminAction(
        req.session.userId!,
        "reject_deposit",
        deposit.userId,
        `Dépôt ${deposit.id} rejeté; compte de paiement ${deposit.accountNumber || "non renseigné"}; opérateur ${deposit.paymentMethod || deposit.channelName || "non renseigné"}.`,
      );
      res.json(sanitizeDepositForClient(deposit));
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/banker/withdrawals/:id/approve", requireBanker, async (req, res) => {
    try {
      const withdrawal = await storage.claimWithdrawalFinalization(
        parseInt(getRouteParam(req.params.id)),
        "approved",
        req.session.userId!,
        false,
      );
      if (!withdrawal) return res.status(409).json({ message: "Ce retrait a déjà été traité." });
      await storage.logAdminAction(
        req.session.userId!,
        "approve_withdrawal",
        withdrawal.userId,
        `Retrait ${withdrawal.id} approuvé: ${withdrawal.netAmount} FCFA; compte destinataire ${withdrawal.accountNumber}; titulaire ${withdrawal.accountName}; pays ${withdrawal.country}; opérateur ${withdrawal.paymentMethod}.`,
      );
      res.json(sanitizeWithdrawalForClient(withdrawal));
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/banker/withdrawals/:id/reject", requireBanker, async (req, res) => {
    try {
      const withdrawal = await storage.claimWithdrawalFinalization(
        parseInt(getRouteParam(req.params.id)),
        "rejected",
        req.session.userId!,
        false,
      );
      if (!withdrawal) return res.status(409).json({ message: "Ce retrait a déjà été traité." });
      await storage.logAdminAction(
        req.session.userId!,
        "reject_withdrawal",
        withdrawal.userId,
        `Retrait ${withdrawal.id} rejeté et remboursé; compte destinataire ${withdrawal.accountNumber}; titulaire ${withdrawal.accountName}; pays ${withdrawal.country}; opérateur ${withdrawal.paymentMethod}.`,
      );
      res.json(sanitizeWithdrawalForClient(withdrawal));
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  return httpServer;
}
