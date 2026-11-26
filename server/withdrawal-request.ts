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
) {
  const numericAmount = Number(rawAmount);
  const user = await storage.getUser(userId);

  if (!user) {
    throw new WithdrawalRequestError("Non authentifié", 401);
  }

  const settings = await storage.getSettings();
  if (settings.disableAllWithdrawals === "true") {
    const blockReason = settings.withdrawalBlockReason?.trim();
    if (!blockReason) {
      throw new WithdrawalRequestError(
        "Les retraits sont temporairement suspendus. Veuillez réessayer plus tard.",
        503,
      );
    }
    throw new WithdrawalRequestError(blockReason, 423);
  }
  const startHour = settings.withdrawalStartHour;
  const endHour = settings.withdrawalEndHour;
  const timeZone = settings.withdrawalTimezone || DEFAULT_WITHDRAWAL_TIME_ZONE;
  if (settings.disableSundayWithdrawals === "true") {
    let isSunday = false;
    try {
      isSunday = isSundayInTimeZone(now, timeZone);
    } catch {
      throw new WithdrawalRequestError("Le fuseau horaire des retraits n’est pas correctement configuré.", 500);
    }
    if (isSunday) throw new WithdrawalRequestError(SUNDAY_WITHDRAWAL_BLOCK_MESSAGE);
  }

  let withinHours = false;
  try {
    withinHours = isWithinWithdrawalHours(now, startHour, endHour, timeZone);
  } catch {
    throw new WithdrawalRequestError("Les horaires de retrait ne sont pas correctement configurés.", 500);
  }
  if (!withinHours) {
    throw new WithdrawalRequestError(
      `Les retraits sont disponibles de ${startHour} h à ${endHour} h, heure du Tchad.`,
    );
  }

  const minWithdrawal = parseInt(settings.minWithdrawal || "1000");
  if (!Number.isInteger(numericAmount) || numericAmount < minWithdrawal) {
    throw new WithdrawalRequestError(`Montant minimum: ${minWithdrawal} FCFA`);
  }

  if (!await storage.hasActiveStableProduct(user.id)) {
    throw new WithdrawalRequestError("Vous devez avoir un produit à gains quotidiens actif pour effectuer un retrait.");
  }

  if (user.isWithdrawalBlocked) {
    throw new WithdrawalRequestError("Retraits bloqués sur ce compte");
  }

  if (user.mustInviteToWithdraw) {
    const stats = await storage.getTeamStats(user.id);
    if (stats.level1Invested < 1) {
      throw new WithdrawalRequestError("Invitez quelqu'un qui investit");
    }
  }

  const balance = parseFloat(user.balance);
  if (numericAmount > balance) {
    throw new WithdrawalRequestError("Votre solde est insuffisant pour effectuer ce retrait.");
  }

  let wallet: WithdrawalWallet | undefined;
  if (user.country.trim().toUpperCase() === "BJ") {
    const selectedWalletId = typeof rawWalletId === "number"
      ? rawWalletId
      : typeof rawWalletId === "string" && rawWalletId.trim()
        ? Number(rawWalletId)
        : Number.NaN;
    if (!Number.isSafeInteger(selectedWalletId) || selectedWalletId <= 0) {
      throw new WithdrawalRequestError("Sélectionnez le portefeuille de retrait pour le Bénin.");
    }

    const userWallets = await storage.getWallets(user.id);
    wallet = userWallets.find((candidate) => candidate.id === selectedWalletId);
    if (!wallet || wallet.country.trim().toUpperCase() !== "BJ") {
      throw new WithdrawalRequestError("Portefeuille de retrait invalide pour le Bénin.");
    }
  } else {
    wallet = await storage.getDefaultWallet(user.id);
  }

  if (!wallet) {
    throw new WithdrawalRequestError("Enregistrez un portefeuille de retrait");
  }

  const todayCount = await storage.getUserWithdrawalCountToday(user.id);
  const maxPerDay = parseInt(settings.maxWithdrawalsPerDay || "1");
  if (todayCount >= maxPerDay) {
    throw new WithdrawalRequestError(
      `Maximum ${maxPerDay} retrait${maxPerDay > 1 ? "s" : ""} par jour`,
    );
  }

  const fees = parseFloat(settings.withdrawalFees || "18");
  const feeAmount = Math.round(numericAmount * fees / 100);
  const netAmount = numericAmount - feeAmount;

  const withdrawal = await storage.reserveWithdrawal(user.id, numericAmount, {
    netAmount,
    fees: feeAmount,
    accountName: wallet.accountName,
    accountNumber: wallet.accountNumber,
    country: wallet.country,
    paymentMethod: wallet.paymentMethod,
    status: "pending",
  });
  if (!withdrawal) {
    throw new WithdrawalRequestError("Votre solde est insuffisant pour effectuer ce retrait.");
  }

  return { user, wallet, withdrawal, amount: numericAmount, netAmount };
}