import type { User, Withdrawal, WithdrawalWallet } from "../shared/schema";
import {
  DEFAULT_WITHDRAWAL_TIME_ZONE,
  isSundayInTimeZone,
  isWithinWithdrawalHours,
  SUNDAY_WITHDRAWAL_BLOCK_MESSAGE,
} from "../shared/withdrawal-hours";

export interface WithdrawalRequestStorage {
  getUser(userId: number): Promise<User | undefined>;
  hasActiveStableProduct(userId: number): Promise<boolean>;
  getSettings(): Promise<Record<string, string>>;
  getTeamStats(userId: number): Promise<{ level1Invested: number }>;
  getWallets(userId: number): Promise<WithdrawalWallet[]>;
  getDefaultWallet(userId: number): Promise<WithdrawalWallet | undefined>;
  getUserWithdrawalCountToday(userId: number): Promise<number>;
  reserveWithdrawal(
    userId: number,
    amount: number,
    data: Partial<Withdrawal>,
  ): Promise<Withdrawal | undefined>;
}

export class WithdrawalRequestError extends Error {
  constructor(
    message: string,
    readonly statusCode = 400,
  ) {
    super(message);
    this.name = "WithdrawalRequestError";
  }
}

export async function requestWithdrawal(
  userId: number,
  rawAmount: unknown,
  storage: WithdrawalRequestStorage,
  rawWalletId?: unknown,
  now = new Date(),
  options: { expectedWalletId?: number; claudePayOrderId?: string } = {},
) {
  const numericAmount = Number(rawAmount);
  const user = await storage.getUser(userId);

  if (!user) {
    throw new WithdrawalRequestError("Not authenticated", 401);
  }

  const settings = await storage.getSettings();
  if (settings.disableAllWithdrawals === "true") {
    const blockReason = settings.withdrawalBlockReason?.trim();
    if (!blockReason) {
      throw new WithdrawalRequestError(
        "Withdrawals are temporarily suspended. Please try again later.",
        503,
      );
    }
    throw new WithdrawalRequestError(blockReason, 423);
  }
  const startHour = settings.withdrawalStartHour || "9";
  const endHour = settings.withdrawalEndHour || "17";
  const timeZone = settings.withdrawalTimezone || DEFAULT_WITHDRAWAL_TIME_ZONE;
  if (settings.disableSundayWithdrawals === "true") {
    let isSunday = false;
    try {
      isSunday = isSundayInTimeZone(now, timeZone);
    } catch {
      throw new WithdrawalRequestError("The withdrawal timezone is not configured correctly.", 500);
    }
    if (isSunday) throw new WithdrawalRequestError(SUNDAY_WITHDRAWAL_BLOCK_MESSAGE);
  }

  let withinHours = false;
  try {
    withinHours = isWithinWithdrawalHours(now, startHour, endHour, timeZone);
  } catch {
      throw new WithdrawalRequestError("Withdrawal hours are not configured correctly.", 500);
  }
  if (!withinHours) {
    throw new WithdrawalRequestError(
      `Withdrawals are available from ${startHour}:00 to ${endHour}:00 Philippines time.`,
    );
  }

  const minWithdrawal = parseInt(settings.minWithdrawal || "30");
  if (!Number.isInteger(numericAmount) || numericAmount < minWithdrawal) {
    throw new WithdrawalRequestError(`Minimum withdrawal: ${minWithdrawal} PHP`);
  }

  if (!await storage.hasActiveStableProduct(user.id)) {
    throw new WithdrawalRequestError("You need an active daily-earning product to withdraw.");
  }

  if (user.isWithdrawalBlocked) {
    throw new WithdrawalRequestError("Withdrawals are blocked for this account.");
  }

  if (user.mustInviteToWithdraw) {
    const stats = await storage.getTeamStats(user.id);
    if (stats.level1Invested < 1) {
      throw new WithdrawalRequestError("Invite someone who makes a purchase first.");
    }
  }

  const balance = parseFloat(user.balance);
  if (numericAmount > balance) {
    throw new WithdrawalRequestError("Your balance is too low for this withdrawal.");
  }

  let wallet: WithdrawalWallet | undefined;
  if (user.country.trim().toUpperCase() === "BJ") {
    const selectedWalletId = typeof rawWalletId === "number"
      ? rawWalletId
      : typeof rawWalletId === "string" && rawWalletId.trim()
        ? Number(rawWalletId)
        : Number.NaN;
    if (!Number.isSafeInteger(selectedWalletId) || selectedWalletId <= 0) {
      throw new WithdrawalRequestError("Select a withdrawal wallet.");
    }

    const userWallets = await storage.getWallets(user.id);
    wallet = userWallets.find((candidate) => candidate.id === selectedWalletId);
    if (!wallet || wallet.country.trim().toUpperCase() !== "BJ") {
      throw new WithdrawalRequestError("The selected withdrawal wallet is invalid.");
    }
  } else {
    wallet = await storage.getDefaultWallet(user.id);
  }

  if (!wallet) {
    throw new WithdrawalRequestError("Add a withdrawal wallet first.");
  }
  if (options.expectedWalletId !== undefined && wallet.id !== options.expectedWalletId) {
    throw new WithdrawalRequestError("Your withdrawal wallet changed. Review it and submit again.");
  }

  const todayCount = await storage.getUserWithdrawalCountToday(user.id);
  const maxPerDay = parseInt(settings.maxWithdrawalsPerDay || "1");
  if (todayCount >= maxPerDay) {
    throw new WithdrawalRequestError(
      `Maximum ${maxPerDay} withdrawal${maxPerDay > 1 ? "s" : ""} per day.`,
    );
  }

  const fees = parseFloat(settings.withdrawalFees || "0");
  const feeAmount = Math.round(numericAmount * fees / 100);
  const netAmount = numericAmount - feeAmount;

  const withdrawal = await storage.reserveWithdrawal(user.id, numericAmount, {
    netAmount,
    fees: feeAmount,
    accountName: wallet.accountName,
    accountNumber: wallet.accountNumber,
    country: wallet.country,
    paymentMethod: wallet.paymentMethod,
    status: options.claudePayOrderId ? "processing" : "pending",
    ...(options.claudePayOrderId ? { claudePayOrderId: options.claudePayOrderId } : {}),
  });
  if (!withdrawal) {
    throw new WithdrawalRequestError("Your balance is too low for this withdrawal.");
  }

  return { user, wallet, withdrawal, amount: numericAmount, netAmount };
}