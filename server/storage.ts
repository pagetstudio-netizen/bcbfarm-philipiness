import { 
  users, products, userProducts, deposits, withdrawals, withdrawalProofs, withdrawalWallets,
  paymentChannels, paymentNumbers, stakingProducts, userStakings, referralCommissions, tasks, userTasks, transactions, platformSettings, securityRateLimits, adminAuditLog,
  giftCodes, giftCodeClaims, countries,
  type User, type Product, type UserProduct, type Deposit, type Withdrawal, type WithdrawalWallet,
  type PaymentChannel, type PaymentNumber, type StakingProduct, type UserStaking, type ReferralCommission, type Task, type UserTask, type Transaction, type PlatformSetting, type WithdrawalProof,
  type GiftCode, type GiftCodeClaim, type Country
} from "@shared/schema";
import { db } from "./db";
import { INVITATION_TASK_KEY_PREFIX, countQualifiedDirectReferrals } from "./invitation-tasks";
import { calculateDailyPayout, calculateMaturityPayout } from "./product-payout";
import { isUserProductRevoked } from "./product-revocation";
import {
  getHighestStablePurchasePrice,
  hasReachedProductPurchaseLimit,
  hasPurchasedActivityLaunch,
  hasPurchasedStableProduct,
  isProductStockFull,
} from "../shared/product-purchase-limit";
import { isFirstPaidStableProductPurchase } from "./referral-commission-policy";
import { getStablePurchaseSpinAwards } from "./fortune-wheel-policy";
import { hasQualifyingActiveStableProduct } from "./withdrawal-product-eligibility";
import { FORTUNE_WHEEL_DRAW_PRIZES } from "@shared/fortune-wheel";
import { canResubmitDeposit } from "@shared/deposit-resubmission";
import { getDailyCheckinBonus, getLocalDayStart } from "./daily-checkin-policy";
import {
  calculateDepositBonusAmount,
  isDepositBonusEligible,
} from "./deposit-bonus";
import { eq, and, asc, desc, sql, gte, lte, or, isNull, inArray, lt, ne, ilike } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { hashAdminPin, hashPassword } from "./password-utils";
import { validateUserDeletion } from "./user-deletion-policy";
import { buildDirectReferralCounts } from "./team-details-referrals";
import {
  createWeeklyTeamBonusSnapshot,
  isWeeklyTeamBonusDay,
  WeeklyTeamBonusConflictError,
  WeeklyTeamBonusWrongDayError,
  type WeeklyTeamBonusDay,
  type WeeklyTeamBonusSnapshot,
} from "./weekly-team-bonus";
import { getWeeklyTeamBonusWeekday } from "@shared/weekly-team-bonus";
import { calculatePlatformBalanceTotal } from "./platform-balance-stat";
import { canAdminReapproveRejectedDeposit } from "./payment-finalization-policy";

const DRIMPAY_STATUS_CHECK_SETTING_PREFIX = "__internal_drimpay_status_checks:";
const CLAPAY_STATUS_CHECK_SETTING_PREFIX = "__internal_clapay_status_checks:";
const WEEKLY_TEAM_BONUS_CURSOR_SETTING = "__internal_weekly_team_bonus_cursor";
const WEEKLY_TEAM_BONUS_INITIAL_PERIOD_MS = 7 * 24 * 60 * 60 * 1000;

function maskPublicPhoneNumber(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length <= 6) {
    return `${trimmed.startsWith("+") ? "+" : ""}${"*".repeat(Math.max(3, digits.length))}`;
  }

  const prefixLength = Math.min(digits.length > 10 ? 4 : 3, digits.length - 5);
  return `${trimmed.startsWith("+") ? "+" : ""}${digits.slice(0, prefixLength)}***${digits.slice(-4)}`;
}

async function getPlatformBalanceForStats(): Promise<number> {
  const signupBonusTotals = db.select({
    userId: transactions.userId,
    total: sql<string>`SUM(CAST(${transactions.amount} AS DECIMAL))`.as("total"),
  }).from(transactions)
    .where(or(
      eq(transactions.type, "signup_bonus"),
      and(
        eq(transactions.type, "bonus"),
        sql`LOWER(${transactions.description}) LIKE '%inscription%'`,
      ),
    ))
    .groupBy(transactions.userId)
    .as("signup_bonus_totals");
  const depositUsers = db.select({ userId: deposits.userId })
    .from(deposits)
    .where(eq(deposits.status, "approved"))
    .groupBy(deposits.userId)
    .as("signup_bonus_qualified_deposits");
  const productUsers = db.select({ userId: userProducts.userId })
    .from(userProducts)
    .where(eq(userProducts.isRevoked, false))
    .groupBy(userProducts.userId)
    .as("signup_bonus_qualified_products");

  const entries = await db.select({
    balance: users.balance,
    signupBonusTotal: sql<string>`COALESCE(${signupBonusTotals.total}, 0)::text`,
    isEligibleForSignupBonusCount: sql<boolean>`(
      ${users.hasDeposited}
      OR ${users.hasActiveProduct}
      OR ${depositUsers.userId} IS NOT NULL
      OR ${productUsers.userId} IS NOT NULL
    )`,
  }).from(users)
    .leftJoin(signupBonusTotals, eq(signupBonusTotals.userId, users.id))
    .leftJoin(depositUsers, eq(depositUsers.userId, users.id))
    .leftJoin(productUsers, eq(productUsers.userId, users.id));

  return calculatePlatformBalanceTotal(entries);
}

export interface AdminAuditLogEntry {
  id: number;
  adminId: number;
  actorName: string;
  actorPhone: string;
  actorCountry: string;
  actorIsAdmin: boolean;
  actorIsBanker: boolean;
  action: string;
  targetUserId: number | null;
  targetName: string | null;
  targetPhone: string | null;
  targetCountry: string | null;
  details: string;
  createdAt: Date;
}

export interface AdminAuditLogPage {
  items: AdminAuditLogEntry[];
  hasMore: boolean;
}

function productTermsAtPurchase(product: Product, userProduct: UserProduct): Product {
  return {
    ...product,
    name: userProduct.purchaseProductName ?? product.name,
    price: userProduct.purchasePrice ?? product.price,
    dailyEarnings: userProduct.purchaseDailyEarnings ?? product.dailyEarnings,
    cycleDays: userProduct.purchaseCycleDays ?? product.cycleDays,
    totalReturn: userProduct.purchaseTotalReturn ?? product.totalReturn,
    imageUrl: userProduct.purchaseImageUrl ?? product.imageUrl,
    productType: userProduct.purchaseProductType ?? product.productType,
  };
}

async function getApprovedDepositSummary(userIds: number[], startAt?: Date, endAt?: Date) {
  if (userIds.length === 0) return { amount: 0, count: 0 };

  const conditions = [
    eq(deposits.status, "approved"),
    inArray(deposits.userId, userIds),
    ...(startAt ? [gte(deposits.createdAt, startAt)] : []),
    ...(endAt ? [lt(deposits.createdAt, endAt)] : []),
  ];
  const [summary] = await db.select({
    amount: sql<string>`COALESCE(SUM(${deposits.amount}), 0)`,
    count: sql<number>`COUNT(*)`,
  }).from(deposits).where(and(...conditions));

  return {
    amount: Number(summary?.amount ?? 0),
    count: Number(summary?.count ?? 0),
  };
}

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByPhone(phone: string, country: string): Promise<User | undefined>;
  getUserByPhoneAnyCountry(phone: string): Promise<User | undefined>;
  getUserByReferralCode(code: string): Promise<User | undefined>;
  createUser(data: Partial<User>): Promise<User>;
  updateUser(id: number, data: Partial<User>): Promise<User>;
  deleteUserPermanently(userId: number, actorId: number, confirmation: unknown): Promise<void>;
  claimDailyCheckinBonus(userId: number): Promise<{
    userFound: boolean;
    claimed: boolean;
    balance?: string;
    amount?: number;
  }>;
  adjustBalance(userId: number, wallet: "deposit" | "withdrawal", amount: number, executor?: any): Promise<boolean>;
  getFortuneWheelStatus(
    userId: number,
  ): Promise<{ userFound: boolean; availableSpins: number }>;
  spinFortuneWheel(
    userId: number,
    amount: number | null,
  ): Promise<{ userFound: boolean; claimed: boolean; availableSpins: number }>;
  grantFortuneWheelSpins(userId: number, count: number): Promise<number | undefined>;
  setBalance(userId: number, balance: number): Promise<User>;
  getAllUsers(filter?: string, limit?: number, offset?: number): Promise<{ users: User[], total: number }>;
  
  // Products
  getProducts(): Promise<Product[]>;
  getAllProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  getProductStockCounts(productIds?: number[]): Promise<Record<number, number>>;
  createProduct(data: Partial<Product>): Promise<Product>;
  createProducts(data: Partial<Product>[]): Promise<Product[]>;
  updateProduct(id: number, data: Partial<Product>): Promise<Product>;
  deleteProduct(id: number): Promise<{ archived: boolean }>;
  
  // User Products
  getUserProducts(userId: number): Promise<(UserProduct & { product: Product })[]>;
  getAllUserProducts(userId: number): Promise<{ userProduct: UserProduct; product: Product }[]>;
  hasActiveStableProduct(userId: number): Promise<boolean>;
  purchaseProduct(userId: number, productId: number, assignedByAdmin?: boolean): Promise<UserProduct>;
  removeUserProduct(userId: number, productId: number): Promise<void>;
  updateUserProduct(id: number, data: Partial<UserProduct>): Promise<UserProduct>;
  processEarnings(): Promise<void>;
  
  // Deposits
  createDeposit(data: Partial<Deposit>): Promise<Deposit>;
  getDeposit(id: number): Promise<Deposit | undefined>;
  getDepositBySendavapayReference(reference: string): Promise<Deposit | undefined>;
  getDepositByDrimPayReference(reference: string): Promise<Deposit | undefined>;
  getDepositByDrimPayOrderId(orderId: string): Promise<Deposit | undefined>;
  getDepositByClapaySignature(signature: string): Promise<Deposit | undefined>;
  getDepositByClapayTransactionId(transactionId: string): Promise<Deposit | undefined>;
  getDepositByInpayOutTradeNo(reference: string): Promise<Deposit | undefined>;
  getDepositByWestpayReference(reference: string): Promise<Deposit | undefined>;
  getDepositByAshtechReference(reference: string): Promise<Deposit | undefined>;
  getDepositByAshtechTransactionId(transactionId: string): Promise<Deposit | undefined>;
  getPendingAshtechDeposits(): Promise<Deposit[]>;
  getPendingDrimPayDeposits(): Promise<Deposit[]>;
  incrementDrimPayStatusCheckCount(depositId: number): Promise<number>;
  clearDrimPayStatusCheckCount(depositId: number): Promise<void>;
  incrementClapayStatusCheckCount(depositId: number): Promise<number>;
  clearClapayStatusCheckCount(depositId: number): Promise<void>;
  approveAndCreditDeposit(
    id: number,
    options: {
      bonusEnabled: boolean;
      bonusDay: string;
      bonusPercent: number;
      descriptionLabel?: string;
      processedBy?: number;
      allowRejected?: boolean;
    },
  ): Promise<{ deposit: Deposit; bonusAmount: number } | undefined>;
  claimDepositRejection(
    id: number,
    options?: { processedBy?: number; clearScreenshot?: boolean },
  ): Promise<Deposit | undefined>;
  getDeposits(status?: string): Promise<(Deposit & { user: User })[]>;
  getUserDeposits(userId: number): Promise<Deposit[]>;
  resubmitFailedDeposit(
    userId: number,
    depositId: number,
    description: string,
    screenshot: string,
  ): Promise<
    | { status: "created"; source: Deposit; deposit: Deposit }
    | { status: "not_found" }
    | { status: "not_eligible" }
    | { status: "already_submitted" }
  >;
  updateDeposit(id: number, data: Partial<Deposit>): Promise<Deposit>;
  reopenSendavapayDepositForRetry(
    id: number,
    userId: number,
    paymentToken: string,
  ): Promise<Deposit | undefined>;
  cleanupDepositScreenshots(): Promise<void>;
  processDepositReferralCommissions(userId: number, amount: number): Promise<void>;
  
  // Withdrawals
  createWithdrawal(data: Partial<Withdrawal>): Promise<Withdrawal>;
  reserveWithdrawal(userId: number, amount: number, data: Partial<Withdrawal>): Promise<Withdrawal | undefined>;
  getWithdrawals(status?: string): Promise<(Withdrawal & { user: User })[]>;
  getUserWithdrawals(userId: number): Promise<Withdrawal[]>;
  getUserWithdrawalProofIds(userId: number): Promise<number[]>;
  getPublishedWithdrawalProofs(
    limit: number,
    offset: number,
  ): Promise<Array<
    Pick<WithdrawalProof, "id" | "comment" | "screenshot" | "createdAt"> & { maskedPhone: string }
  >>;
  getPendingWithdrawalProofs(): Promise<Array<
    Pick<WithdrawalProof, "id" | "userId" | "comment" | "screenshot" | "createdAt"> & { userName: string }
  >>;
  reviewWithdrawalProof(
    proofId: number,
    adminId: number,
    decision: "approved" | "rejected",
    rewardAmount?: number,
  ): Promise<{ proof: WithdrawalProof; balance: string } | undefined>;
  submitWithdrawalProof(userId: number, withdrawalId: number, comment: string, screenshot: string): Promise<WithdrawalProof>;
  getWithdrawal(id: number): Promise<Withdrawal | undefined>;
  getWithdrawalByInpayOutTradeNo(reference: string): Promise<Withdrawal | undefined>;
  getWithdrawalByDrimPayReference(reference: string): Promise<Withdrawal | undefined>;
  getWithdrawalByClapaySignature(signature: string): Promise<Withdrawal | undefined>;
  getWithdrawalByClapayTransactionId(transactionId: string): Promise<Withdrawal | undefined>;
  claimClapayWithdrawal(id: number, transactionId: string): Promise<Withdrawal | undefined>;
  releaseClapayWithdrawal(id: number, transactionId: string): Promise<Withdrawal | undefined>;
  claimDrimPayWithdrawal(id: number, externalRef: string): Promise<Withdrawal | undefined>;
  releaseDrimPayWithdrawal(id: number, externalRef: string): Promise<Withdrawal | undefined>;
  claimPpayProsWithdrawal(id: number, merchantOrderNo: string): Promise<Withdrawal | undefined>;
  releasePpayProsWithdrawal(id: number, merchantOrderNo: string): Promise<Withdrawal | undefined>;
  updateWithdrawal(id: number, data: Partial<Withdrawal>): Promise<Withdrawal>;
  claimWithdrawalFinalization(
    id: number,
    status: "approved" | "rejected",
    processedBy?: number,
  ): Promise<Withdrawal | undefined>;
  getUserWithdrawalCountToday(userId: number): Promise<number>;
  
  // Wallets
  getWallets(userId: number): Promise<WithdrawalWallet[]>;
  createWallet(data: Partial<WithdrawalWallet>): Promise<WithdrawalWallet>;
  deleteWallet(userId: number, id: number): Promise<boolean>;
  setDefaultWallet(userId: number, walletId: number): Promise<boolean>;
  getDefaultWallet(userId: number): Promise<WithdrawalWallet | undefined>;
  
  // Payment Channels
  getPaymentChannels(): Promise<PaymentChannel[]>;
  getActivePaymentChannels(): Promise<PaymentChannel[]>;
  getPaymentChannel(id: number): Promise<PaymentChannel | undefined>;
  createPaymentChannel(data: Partial<PaymentChannel>): Promise<PaymentChannel>;
  updatePaymentChannel(id: number, data: Partial<PaymentChannel>): Promise<PaymentChannel>;
  deletePaymentChannel(id: number): Promise<void>;
  
  // Referrals
  getReferrals(userId: number, level: number): Promise<User[]>;
  createReferralCommission(data: Partial<ReferralCommission>): Promise<ReferralCommission>;
  getUserCommissions(userId: number): Promise<number>;
  getTeamStats(userId: number): Promise<{ level1Count: number; level2Count: number; level3Count: number; totalCommission: number; level1Commission: number; level2Commission: number; level3Commission: number; level1Invested: number; level2Invested: number; level3Invested: number; level1Recharged: number; teamRechargeAmount: number; level1RechargeAmount: number; level2RechargeAmount: number; level3RechargeAmount: number }>;
  getTeamStatsSimple(userId: number): Promise<{ level1Count: number; level2Count: number; level3Count: number; totalCommission: number }>;
  
  // Tasks
  getTasks(): Promise<Task[]>;
  getTasksWithStatus(userId: number): Promise<(Task & { isCompleted: boolean; canClaim: boolean; currentInvites: number })[]>;
  updateInvitationTask(id: number, data: Pick<Task, "description" | "requiredInvites" | "reward">): Promise<Task | undefined>;
  archiveInvitationTask(id: number): Promise<Task | undefined>;
  claimTask(userId: number, taskId: number): Promise<void>;
  
  // Transactions
  createTransaction(data: Partial<Transaction>): Promise<Transaction>;
  getUserTransactions(userId: number): Promise<Transaction[]>;
  
  // Settings
  getSetting(key: string): Promise<string | null>;
  getSettings(): Promise<Record<string, string>>;
  setSetting(key: string, value: string, modifiedBy?: number): Promise<void>;
  previewWeeklyTeamBonus(percent: number, day: WeeklyTeamBonusDay): Promise<WeeklyTeamBonusSnapshot>;
  confirmWeeklyTeamBonus(
    input: Pick<WeeklyTeamBonusSnapshot, "periodStart" | "periodEnd" | "day" | "percent" | "snapshotHash">,
    adminId: number,
  ): Promise<WeeklyTeamBonusSnapshot>;
  
  // Admin
  getStats(): Promise<any>;
  logAdminAction(adminId: number, action: string, targetUserId: number | null, details: string): Promise<void>;
  getNonSuperAdminAuditLogs(limit: number, offset: number, search: string): Promise<AdminAuditLogPage>;
  resetStats(): Promise<void>;
  
  // Gift Codes
  getAllGiftCodes(): Promise<GiftCode[]>;
  getGiftCodeByCode(code: string): Promise<GiftCode | undefined>;
  createGiftCode(data: { code: string; amount: string; maxUses: number; expiresAt: Date; createdBy: number }): Promise<GiftCode>;
  deleteGiftCode(id: number): Promise<void>;
  hasUserClaimedGiftCode(userId: number, giftCodeId: number): Promise<boolean>;
  claimGiftCode(userId: number, giftCodeId: number, amount: number): Promise<void>;

  // Countries
  getCountries(): Promise<Country[]>;
  getActiveCountries(): Promise<Country[]>;
  getCountry(id: number): Promise<Country | undefined>;
  createCountry(data: Partial<Country>): Promise<Country>;
  updateCountry(id: number, data: Partial<Country>): Promise<Country>;
  deleteCountry(id: number): Promise<void>;

  // Payment Numbers
  getPaymentNumbers(): Promise<PaymentNumber[]>;
  getAdminPaymentNumberStatistics(): Promise<{
    paymentNumbers: { paymentNumberId: number; totalAmount: number; todayAmount: number }[];
    bankers: {
      bankerId: number;
      fullName: string;
      phone: string;
      country: string;
      totalWithdrawals: number;
      todayWithdrawals: number;
    }[];
  }>;
  getPaymentNumber(id: number): Promise<PaymentNumber | undefined>;
  getPaymentNumbersByCountry(country: string): Promise<PaymentNumber[]>;
  createPaymentNumber(data: Partial<PaymentNumber>): Promise<PaymentNumber>;
  updatePaymentNumber(id: number, data: Partial<PaymentNumber>): Promise<PaymentNumber>;
  deletePaymentNumber(id: number): Promise<void>;

  // Staking
  getStakingProducts(): Promise<StakingProduct[]>;
  getActiveStakingProducts(): Promise<StakingProduct[]>;
  getStakingProduct(id: number): Promise<StakingProduct | undefined>;
  createStakingProduct(data: Partial<StakingProduct>): Promise<StakingProduct>;
  updateStakingProduct(id: number, data: Partial<StakingProduct>): Promise<StakingProduct>;
  deleteStakingProduct(id: number): Promise<void>;
  purchaseStaking(userId: number, stakingProductId: number): Promise<UserStaking>;
  getUserStakings(userId: number): Promise<(UserStaking & { product: StakingProduct })[]>;
  getAllUserStakings(): Promise<(UserStaking & { product: StakingProduct; user: User })[]>;
  releaseMaturedStakings(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async deleteUserPermanently(userId: number, actorId: number, confirmation: unknown): Promise<void> {
    await db.transaction(async (tx) => {
      // Lock both accounts: roles and the target must remain valid until commit.
      const locked = await tx.select().from(users)
        .where(inArray(users.id, [actorId, userId])).orderBy(asc(users.id)).for("update");
      const actor = locked.find((user) => user.id === actorId);
      const target = locked.find((user) => user.id === userId);
      validateUserDeletion(actor, target, confirmation);
      const [processing] = await tx.select({ id: withdrawals.id }).from(withdrawals)
        .where(and(eq(withdrawals.userId, userId), eq(withdrawals.status, "processing"))).limit(1);
      if (processing) throw new Error("Un retrait est en cours de traitement. Attendez son statut final avant de supprimer ce compte.");

      await tx.delete(giftCodeClaims).where(eq(giftCodeClaims.userId, userId));
      // Keep codes and claims belonging to other users; transfer administrative ownership.
      await tx.update(giftCodes).set({ createdBy: actorId }).where(eq(giftCodes.createdBy, userId));
      await tx.delete(referralCommissions).where(or(
        eq(referralCommissions.userId, userId), eq(referralCommissions.fromUserId, userId),
      ));
      await tx.delete(userTasks).where(eq(userTasks.userId, userId));
      await tx.delete(userStakings).where(eq(userStakings.userId, userId));
      await tx.delete(userProducts).where(eq(userProducts.userId, userId));
      await tx.delete(transactions).where(eq(transactions.userId, userId));
      await tx.delete(deposits).where(eq(deposits.userId, userId));
      await tx.delete(withdrawalProofs).where(eq(withdrawalProofs.userId, userId));
      await tx.delete(withdrawals).where(eq(withdrawals.userId, userId));
      await tx.delete(withdrawalWallets).where(eq(withdrawalWallets.userId, userId));
      await tx.delete(adminAuditLog).where(or(
        eq(adminAuditLog.adminId, userId), eq(adminAuditLog.targetUserId, userId),
      ));
      await tx.update(users).set({ referredBy: null }).where(eq(users.referredBy, target!.referralCode));
      await tx.update(users).set({ adminSetBy: null }).where(eq(users.adminSetBy, userId));
      await tx.update(users).set({ bankerSetBy: null }).where(eq(users.bankerSetBy, userId));
      await tx.update(users).set({ promoterSetBy: null }).where(eq(users.promoterSetBy, userId));
      await tx.update(deposits).set({ processedBy: null }).where(eq(deposits.processedBy, userId));
      await tx.update(withdrawals).set({ processedBy: null }).where(eq(withdrawals.processedBy, userId));
      await tx.update(platformSettings).set({ modifiedBy: null }).where(eq(platformSettings.modifiedBy, userId));
      await tx.execute(sql`DELETE FROM "session" WHERE sess->>'userId' = ${String(userId)}`);
      await tx.delete(users).where(eq(users.id, userId));
    });
  }

  // Users
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByPhone(phone: string, country: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(and(eq(users.phone, phone), eq(users.country, country)));
    return user || undefined;
  }

  async getUserByPhoneAnyCountry(phone: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.phone, phone));
    return user || undefined;
  }

  async getUserByReferralCode(code: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(
      sql`UPPER(${users.referralCode}) = UPPER(${code})`
    );
    return user || undefined;
  }

  async createUser(data: Partial<User>): Promise<User> {
    const referralCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const hashedPassword = await hashPassword(data.password!);

    // Get signup bonus from settings (default 200)
    let signupBonus = "200";
    try {
      const settings = await this.getSettings();
      signupBonus = settings.signupBonus || "200";
    } catch {}

    const [user] = await db.insert(users).values({
      ...data,
      password: hashedPassword,
      referralCode,
      balance: signupBonus,
      depositBalance: signupBonus,
      withdrawalBalance: "0",
    } as any).returning();
    
    await this.createTransaction({
      userId: user.id,
      type: "bonus",
      amount: signupBonus,
      description: "Bonus d'inscription",
    });
    
    return user;
  }

  async updateUser(id: number, data: Partial<User>): Promise<User> {
    const balanceFields = ["balance", "depositBalance", "withdrawalBalance"] as const;
    if (balanceFields.some((field) => Object.hasOwn(data, field) && data[field] !== undefined)) {
      throw new Error("Le solde doit être modifié par une opération financière dédiée.");
    }

    const safeData = { ...data };
    if (safeData.password) {
      safeData.password = await hashPassword(safeData.password);
    }
    if (typeof safeData.adminPin === "string" && safeData.adminPin) {
      safeData.adminPin = await hashAdminPin(safeData.adminPin);
    }
    const invalidatesSessions = [
      "adminPin",
      "isAdmin",
      "isSuperAdmin",
      "isBanned",
      "isBanker",
      "isAdminPasswordRequired",
    ].some((field) => Object.hasOwn(safeData, field) && safeData[field as keyof User] !== undefined);

    return db.transaction(async (tx) => {
      const [user] = await tx.update(users)
        .set(safeData)
        .where(eq(users.id, id))
        .returning();
      if (!user) throw new Error("Utilisateur non trouvé");
      if (invalidatesSessions) {
        await tx.execute(sql`DELETE FROM "session" WHERE sess->>'userId' = ${String(id)}`);
      }
      return user;
    });
  }

  async consumeSecurityRateLimit(
    keyHash: string,
    limit: number,
    windowMs: number,
  ): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
    if (!keyHash || !Number.isSafeInteger(limit) || limit < 1 || !Number.isSafeInteger(windowMs) || windowMs < 1) {
      throw new Error("Paramètres de limitation de tentatives invalides.");
    }

    const windowExpired = sql`
      ${securityRateLimits.windowStartedAt} + (${windowMs} * INTERVAL '1 millisecond') <= NOW()
    `;
    const [entry] = await db.insert(securityRateLimits)
      .values({ keyHash, windowStartedAt: new Date(), hitCount: 1 })
      .onConflictDoUpdate({
        target: securityRateLimits.keyHash,
        set: {
          windowStartedAt: sql`
            CASE WHEN ${windowExpired}
              THEN NOW()
              ELSE ${securityRateLimits.windowStartedAt}
            END
          `,
          hitCount: sql`
            CASE WHEN ${windowExpired}
              THEN 1
              ELSE LEAST(${securityRateLimits.hitCount} + 1, ${limit + 1})
            END
          `,
        },
      })
      .returning({
        hitCount: securityRateLimits.hitCount,
        windowStartedAt: securityRateLimits.windowStartedAt,
      });

    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((entry.windowStartedAt.getTime() + windowMs - Date.now()) / 1000),
    );
    return {
      allowed: entry.hitCount <= limit,
      retryAfterSeconds: entry.hitCount <= limit ? 0 : retryAfterSeconds,
    };
  }

  async clearSecurityRateLimits(keyHashes: string[]): Promise<void> {
    if (keyHashes.length === 0) return;
    await db.delete(securityRateLimits).where(inArray(securityRateLimits.keyHash, keyHashes));
  }

  async claimDailyCheckinBonus(userId: number): Promise<{
    userFound: boolean;
    claimed: boolean;
    balance?: string;
    amount?: number;
  }> {
    const bonusAmount = getDailyCheckinBonus(await this.getSetting("dailyCheckinBonus"));
    const now = new Date();
    const todayStart = getLocalDayStart(now);

    return db.transaction(async (tx) => {
      const [updatedUser] = await tx.update(users).set({
        balance: sql`${users.balance} + ${bonusAmount}`,
        depositBalance: sql`${users.depositBalance} + ${bonusAmount}`,
        lastDailyBonusClaim: now,
      }).where(and(
        eq(users.id, userId),
        or(isNull(users.lastDailyBonusClaim), lt(users.lastDailyBonusClaim, todayStart)),
      )).returning({ balance: users.balance });

      if (!updatedUser) {
        const [existingUser] = await tx.select({ id: users.id })
          .from(users)
          .where(eq(users.id, userId));
        return { userFound: Boolean(existingUser), claimed: false };
      }

      await tx.insert(transactions).values({
        userId,
        type: "daily_checkin",
        amount: String(bonusAmount),
        description: "Bonus de présence quotidien",
      });

      return {
        userFound: true,
        claimed: true,
        amount: bonusAmount,
        balance: updatedUser.balance,
      };
    });
  }

  async adjustBalance(
    userId: number,
    wallet: "deposit" | "withdrawal",
    amount: number,
    executor: any = db,
  ): Promise<boolean> {
    if (!Number.isFinite(amount) || Math.round(amount * 100) !== amount * 100) {
      throw new Error("Montant de solde invalide");
    }

    const delta = Number(amount.toFixed(2));
    if (delta >= 0) {
      const walletUpdate = wallet === "deposit"
        ? { depositBalance: sql`${users.depositBalance} + ${delta}` }
        : { withdrawalBalance: sql`${users.withdrawalBalance} + ${delta}` };
      const [updated] = await executor.update(users).set({
        ...walletUpdate,
        balance: sql`${users.balance} + ${delta}`,
      }).where(eq(users.id, userId)).returning({ id: users.id });
      return Boolean(updated);
    }

    const debit = Number((-delta).toFixed(2));
    const bucketUpdates = wallet === "deposit"
      ? {
          depositBalance: sql`${users.depositBalance} - LEAST(${users.depositBalance}, ${debit})`,
          withdrawalBalance: sql`GREATEST(${users.withdrawalBalance} - GREATEST(${debit} - ${users.depositBalance}, 0), 0)`,
        }
      : {
          withdrawalBalance: sql`${users.withdrawalBalance} - LEAST(${users.withdrawalBalance}, ${debit})`,
          depositBalance: sql`GREATEST(${users.depositBalance} - GREATEST(${debit} - ${users.withdrawalBalance}, 0), 0)`,
        };
    const [updated] = await executor.update(users).set({
      ...bucketUpdates,
      balance: sql`${users.balance} - ${debit}`,
    }).where(and(
      eq(users.id, userId),
      gte(users.balance, debit.toFixed(2)),
    )).returning({ id: users.id });
    return Boolean(updated);
  }

  async getFortuneWheelStatus(
    userId: number,
  ): Promise<{ userFound: boolean; availableSpins: number }> {
    const [user] = await db.select({ fortuneWheelSpins: users.fortuneWheelSpins })
      .from(users)
      .where(eq(users.id, userId));
    return {
      userFound: Boolean(user),
      availableSpins: Math.max(0, Number(user?.fortuneWheelSpins ?? 0)),
    };
  }

  async spinFortuneWheel(
    userId: number,
    amount: number | null,
  ): Promise<{ userFound: boolean; claimed: boolean; availableSpins: number }> {
    if (
      amount !== null &&
      !FORTUNE_WHEEL_DRAW_PRIZES.includes(amount as (typeof FORTUNE_WHEEL_DRAW_PRIZES)[number])
    ) {
      throw new Error("Montant du gain invalide.");
    }

    return db.transaction(async (tx) => {
      const [lockedUser] = await tx
        .select({ fortuneWheelSpins: users.fortuneWheelSpins })
        .from(users)
        .where(eq(users.id, userId))
        .for("update");

      if (!lockedUser) {
        return { userFound: false, claimed: false, availableSpins: 0 };
      }

      const availableSpins = Math.max(0, Number(lockedUser.fortuneWheelSpins));
      if (availableSpins === 0) {
        return { userFound: true, claimed: false, availableSpins: 0 };
      }

      const [updatedSpins] = await tx.update(users)
        .set({ fortuneWheelSpins: sql`${users.fortuneWheelSpins} - 1` })
        .where(and(eq(users.id, userId), gte(users.fortuneWheelSpins, 1)))
        .returning({ fortuneWheelSpins: users.fortuneWheelSpins });
      if (!updatedSpins) {
        return { userFound: true, claimed: false, availableSpins: 0 };
      }

      if (amount !== null) {
        const updated = await this.adjustBalance(userId, "deposit", amount, tx);
        if (!updated) throw new Error("Impossible de créditer le gain.");

        await tx.insert(transactions).values({
          userId,
          type: "wheel_prize",
          amount: amount.toString(),
          description: "Roue de la fortune",
        });
      }

      return {
        userFound: true,
        claimed: true,
        availableSpins: updatedSpins.fortuneWheelSpins,
      };
    });
  }

  async grantFortuneWheelSpins(userId: number, count: number): Promise<number | undefined> {
    if (!Number.isSafeInteger(count) || count < 1 || count > 1000) {
      throw new Error("Le nombre de tours doit être compris entre 1 et 1 000.");
    }
    const [updated] = await db.update(users)
      .set({ fortuneWheelSpins: sql`${users.fortuneWheelSpins} + ${count}` })
      .where(eq(users.id, userId))
      .returning({ fortuneWheelSpins: users.fortuneWheelSpins });
    return updated?.fortuneWheelSpins;
  }

  async setBalance(userId: number, balance: number): Promise<User> {
    if (!Number.isFinite(balance) || balance < 0) {
      throw new Error("Le solde doit être un montant positif ou nul.");
    }

    const total = Number(balance.toFixed(2));
    const [user] = await db.update(users).set({
      depositBalance: total.toFixed(2),
      withdrawalBalance: "0.00",
      balance: total.toFixed(2),
    }).where(eq(users.id, userId)).returning();
    if (!user) throw new Error("Utilisateur non trouvé");
    return user;
  }

  async getAllUsers(filter?: string, limit: number = 50, offset: number = 0): Promise<{ users: User[], total: number }> {
    let conditions: any[] = [];
    
    if (filter && filter.trim()) {
      const searchTerm = `%${filter.trim().toLowerCase()}%`;
      conditions.push(
        or(
          sql`LOWER(${users.phone}) LIKE ${searchTerm}`,
          sql`LOWER(${users.fullName}) LIKE ${searchTerm}`,
          sql`LOWER(${users.referralCode}) LIKE ${searchTerm}`
        )
      );
    }
    
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    
    const [countResult] = await db.select({ count: sql<number>`count(*)` })
      .from(users)
      .where(whereClause);
    
    const userList = await db.select()
      .from(users)
      .where(whereClause)
      .orderBy(desc(users.createdAt))
      .limit(limit)
      .offset(offset);
    
    return { users: userList, total: Number(countResult.count) };
  }

  async searchBankerUsers(filter: string, limit: number = 30, offset: number = 0) {
    const searchTerm = filter.trim().toLowerCase();
    const whereClause = and(
      eq(users.isAdmin, false),
      eq(users.isSuperAdmin, false),
      eq(users.isBanker, false),
      or(
        sql`strpos(LOWER(${users.phone}), ${searchTerm}) > 0`,
        sql`strpos(LOWER(${users.fullName}), ${searchTerm}) > 0`,
      ),
    );
    const [countResult] = await db.select({ count: sql<number>`count(*)` })
      .from(users)
      .where(whereClause);
    const total = Number(countResult.count);
    if (offset >= total) return { users: [], total };
    const userRows = await db.select({
      id: users.id,
      fullName: users.fullName,
      phone: users.phone,
      country: users.country,
      balance: users.balance,
    })
      .from(users)
      .where(whereClause)
      .orderBy(desc(users.createdAt))
      .limit(limit)
      .offset(offset);
    const userIds = userRows.map((user) => user.id);
    const activePositions = userIds.length
      ? await db.select({
          userProduct: userProducts,
          product: products,
        })
          .from(userProducts)
          .innerJoin(products, eq(userProducts.productId, products.id))
          .where(and(
            inArray(userProducts.userId, userIds),
            eq(userProducts.isActive, true),
            eq(userProducts.isRevoked, false),
            sql`${userProducts.daysRemaining} > 0`,
          ))
          .orderBy(asc(userProducts.purchaseDate))
      : [];
    const productsByUser = new Map<number, Array<{ name: string; daysRemaining: number }>>();
    for (const position of activePositions) {
      const userProductsForUser = productsByUser.get(position.userProduct.userId) ?? [];
      userProductsForUser.push({
        name: productTermsAtPurchase(position.product, position.userProduct).name,
        daysRemaining: position.userProduct.daysRemaining,
      });
      productsByUser.set(position.userProduct.userId, userProductsForUser);
    }

    return {
      total,
      users: userRows.map((user) => ({
        ...user,
        activeProducts: productsByUser.get(user.id) ?? [],
      })),
    };
  }

  // Products
  async getProducts(): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.isActive, true)).orderBy(products.sortOrder);
  }

  async getAllProducts(): Promise<Product[]> {
    return await db.select().from(products).orderBy(products.sortOrder);
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product || undefined;
  }

  async getProductStockCounts(productIds?: number[]): Promise<Record<number, number>> {
    if (productIds?.length === 0) return {};
    const conditions = [
      eq(userProducts.assignedByAdmin, false),
      ...(productIds ? [inArray(userProducts.productId, productIds)] : []),
    ];
    const rows = await db.select({
      productId: userProducts.productId,
      count: sql<number>`count(distinct ${userProducts.userId})::int`,
    }).from(userProducts)
      .where(and(...conditions))
      .groupBy(userProducts.productId);
    return Object.fromEntries(rows.map((row) => [row.productId, Number(row.count)]));
  }

  async createProduct(data: Partial<Product>): Promise<Product> {
    const [product] = await db.insert(products).values(data as any).returning();
    return product;
  }

  async createProducts(data: Partial<Product>[]): Promise<Product[]> {
    if (data.length === 0) return [];
    return await db.insert(products).values(data as any[]).returning();
  }

  async updateProduct(id: number, data: Partial<Product>): Promise<Product> {
    const [product] = await db.update(products).set(data).where(eq(products.id, id)).returning();
    return product;
  }

  async deleteProduct(id: number): Promise<{ archived: boolean }> {
    return db.transaction(async (tx) => {
      const [product] = await tx.select({ id: products.id })
        .from(products)
        .where(eq(products.id, id))
        .for("update");
      if (!product) return { archived: false };

      const linkedPurchases = await tx.select({ id: userProducts.id })
        .from(userProducts)
        .where(eq(userProducts.productId, id))
        .limit(1);
      const linkedCommissions = await tx.select({ id: referralCommissions.id })
        .from(referralCommissions)
        .where(eq(referralCommissions.productId, id))
        .limit(1);

      if (linkedPurchases.length > 0 || linkedCommissions.length > 0) {
        await tx.update(products)
          .set({ isActive: false, isArchived: true })
          .where(eq(products.id, id));
        return { archived: true };
      }

      await tx.delete(products).where(eq(products.id, id));
      return { archived: false };
    });
  }

  // User Products
  async getUserProducts(userId: number): Promise<(UserProduct & { product: Product })[]> {
    const result = await db.select({
      userProduct: userProducts,
      product: products,
    }).from(userProducts)
      .innerJoin(products, eq(userProducts.productId, products.id))
      .where(and(eq(userProducts.userId, userId), eq(userProducts.isActive, true)));
    
    return result.map(r => ({
      ...r.userProduct,
      product: productTermsAtPurchase(r.product, r.userProduct),
    }));
  }

  async hasActiveStableProduct(userId: number): Promise<boolean> {
    const positions = await db.select({
      purchaseProductType: userProducts.purchaseProductType,
      currentProductType: products.productType,
      isActive: userProducts.isActive,
      isRevoked: userProducts.isRevoked,
      daysRemaining: userProducts.daysRemaining,
      assignedByAdmin: userProducts.assignedByAdmin,
    })
      .from(userProducts)
      .innerJoin(products, eq(userProducts.productId, products.id))
      .where(eq(userProducts.userId, userId));

    return hasQualifyingActiveStableProduct(positions);
  }

  async getAllUserProducts(userId: number): Promise<{ userProduct: UserProduct; product: Product }[]> {
    const result = await db.select({
      userProduct: userProducts,
      product: products,
    }).from(userProducts)
      .innerJoin(products, eq(userProducts.productId, products.id))
      .where(eq(userProducts.userId, userId));

    const hasLegacyRevocationCandidates = result.some(
      ({ userProduct }) => !userProduct.isActive && !userProduct.isRevoked,
    );
    const legacyRevocations = hasLegacyRevocationCandidates
      ? await db.select({
          details: adminAuditLog.details,
          revokedAt: adminAuditLog.createdAt,
        }).from(adminAuditLog).where(and(
          eq(adminAuditLog.action, "revoke_product"),
          eq(adminAuditLog.targetUserId, userId),
          sql`${adminAuditLog.details} ~ '^Produit [0-9]+ révoqué$'`,
        ))
      : [];
    const legacyRevocationEvents = legacyRevocations.flatMap((log) => {
      const match = /^Produit ([0-9]+) révoqué$/.exec(log.details);
      const productId = Number(match?.[1]);
      return match && Number.isInteger(productId)
        ? [{ productId, revokedAt: log.revokedAt }]
        : [];
    });

    return result.map((row) => ({
      userProduct: {
        ...row.userProduct,
        isRevoked: isUserProductRevoked(row.userProduct, legacyRevocationEvents),
      },
      product: productTermsAtPurchase(row.product, row.userProduct),
    })).sort((a, b) => {
      const dateA = a.userProduct.purchaseDate ? new Date(a.userProduct.purchaseDate).getTime() : 0;
      const dateB = b.userProduct.purchaseDate ? new Date(b.userProduct.purchaseDate).getTime() : 0;
      return dateB - dateA;
    });
  }

  async purchaseProduct(userId: number, productId: number, assignedByAdmin = false): Promise<UserProduct> {
    const purchase = await db.transaction(async (tx) => {
      const [product] = await tx.select().from(products)
        .where(eq(products.id, productId))
        .for("update");
      if (!product) throw new Error("Produit non trouvé");
      if (!assignedByAdmin && !product.isActive) {
        throw new Error("Ce produit n’est plus disponible.");
      }

      const [user] = await tx.select().from(users)
        .where(eq(users.id, userId))
        .for("update");
      if (!user) throw new Error("Utilisateur non trouvé");

      if (!assignedByAdmin && !product.isFree && product.purchaseLimitPerUser) {
        const [purchaseCountRow] = await tx.select({
          count: sql<number>`count(*)::int`,
        }).from(userProducts).where(and(
          eq(userProducts.userId, userId),
          eq(userProducts.productId, productId),
          eq(userProducts.assignedByAdmin, false),
        ));
        if (hasReachedProductPurchaseLimit(product.purchaseLimitPerUser, Number(purchaseCountRow?.count ?? 0))) {
          throw new Error("Stock épuisé.");
        }
      }

      if (!assignedByAdmin && product.productType === "activity") {
        const priorPurchases = await tx.select({
          purchaseProductType: userProducts.purchaseProductType,
          currentProductType: products.productType,
          purchasePrice: userProducts.purchasePrice,
          currentPrice: products.price,
          isFree: products.isFree,
          purchaseLaunchDate: userProducts.purchaseLaunchDate,
          purchaseLaunchTime: userProducts.purchaseLaunchTime,
          productLaunchDate: products.launchDate,
          productLaunchTime: products.launchTime,
          assignedByAdmin: userProducts.assignedByAdmin,
        }).from(userProducts)
          .innerJoin(products, eq(userProducts.productId, products.id))
          .where(and(
            eq(userProducts.userId, userId),
            eq(userProducts.assignedByAdmin, false),
          ));
        const stablePurchases = priorPurchases.map((row) => ({
          productType: row.purchaseProductType ?? row.currentProductType,
          purchasePrice: row.purchasePrice,
          productPrice: row.currentPrice,
          isFree: row.isFree,
          assignedByAdmin: row.assignedByAdmin,
        }));
        if (!hasPurchasedStableProduct(stablePurchases)) {
          throw new Error("Vous devez d’abord acheter un produit à gains quotidiens avant de pouvoir acheter un produit d’activité.");
        }
        const highestStablePurchasePrice = getHighestStablePurchasePrice(stablePurchases);
        if (highestStablePurchasePrice == null) {
          throw new Error("Impossible de vérifier le plafond d’achat lié à votre produit à gains quotidiens. Contactez le service client.");
        }
        if (product.price > highestStablePurchasePrice) {
          throw new Error(
            `Le prix de ce produit d’activité dépasse votre plafond de ${highestStablePurchasePrice.toLocaleString("fr-FR")} FCFA. Achetez un produit à gains quotidiens d’un montant supérieur ou égal pour débloquer ce produit.`,
          );
        }
        if (hasPurchasedActivityLaunch(product.launchDate, product.launchTime, priorPurchases.map((row) => ({
          productType: row.purchaseProductType ?? row.currentProductType,
          launchDate: row.purchaseLaunchDate ?? row.productLaunchDate,
          launchTime: row.purchaseLaunchTime ?? row.productLaunchTime,
          assignedByAdmin: row.assignedByAdmin,
        })))) {
          throw new Error("Vous avez déjà acheté un produit d’activité pour ce lancement. Vous pourrez en acheter un autre au prochain lancement.");
        }
      }

      if (!assignedByAdmin && !product.isFree && product.stockLimit != null) {
        const [countRow] = await tx.select({
          count: sql<number>`count(distinct ${userProducts.userId})::int`,
        }).from(userProducts).where(and(
          eq(userProducts.productId, productId),
          eq(userProducts.assignedByAdmin, false),
        ));
        const stockCount = Number(countRow?.count ?? 0);
        if (isProductStockFull(product.stockLimit, stockCount)) {
          throw new Error("Stock épuisé.");
        }
      }

      const isPaidPurchase = !product.isFree && !assignedByAdmin;
      let isFirstStableProductPurchase = false;
      if (isPaidPurchase) {
        if (product.productType === "stable") {
          const previousPurchases = await tx.select({
            purchaseProductType: userProducts.purchaseProductType,
            currentProductType: products.productType,
            purchasePrice: userProducts.purchasePrice,
            currentPrice: products.price,
            isFree: products.isFree,
            assignedByAdmin: userProducts.assignedByAdmin,
          })
          .from(userProducts)
          .innerJoin(products, eq(userProducts.productId, products.id))
          .where(eq(userProducts.userId, userId));

          isFirstStableProductPurchase = isFirstPaidStableProductPurchase(
            product.productType,
            isPaidPurchase,
            assignedByAdmin,
            previousPurchases.map((purchase) => ({
              productType: purchase.purchaseProductType ?? purchase.currentProductType,
              purchasePrice: purchase.purchasePrice,
              productPrice: purchase.currentPrice,
              isFree: purchase.isFree,
              assignedByAdmin: purchase.assignedByAdmin,
            })),
          );
        }

        const balance = Number(user.balance);
        if (!Number.isFinite(balance) || balance < product.price) {
          throw new Error("Votre solde est insuffisant pour acheter ce produit.");
        }
        if (!await this.adjustBalance(userId, "deposit", -product.price, tx)) {
          throw new Error("Votre solde est insuffisant pour acheter ce produit.");
        }
        await tx.update(users).set({ hasActiveProduct: true }).where(eq(users.id, userId));
        await tx.insert(transactions).values({
          userId,
          type: "purchase",
          amount: (-product.price).toString(),
          description: `Achat ${product.name}`,
        });
      } else {
        await tx.update(users)
          .set({ hasActiveProduct: true })
          .where(eq(users.id, userId));
      }

      const [userProduct] = await tx.insert(userProducts).values({
        userId,
        productId,
        daysRemaining: product.cycleDays,
        assignedByAdmin,
        lastEarningDate: new Date(),
        purchasePrice: product.price,
        purchaseDailyEarnings: product.dailyEarnings,
        purchaseCycleDays: product.cycleDays,
        purchaseTotalReturn: product.totalReturn,
        purchaseProductName: product.name,
        purchaseImageUrl: product.imageUrl,
        purchaseProductType: product.productType,
        purchaseLaunchDate: product.productType === "activity" ? product.launchDate : null,
        purchaseLaunchTime: product.productType === "activity" ? product.launchTime : null,
        payoutMode: product.productType === "stable" ? "daily" : "maturity",
        purchasePrepaidEarnings: 0,
      }).returning();

      const spinAwards = getStablePurchaseSpinAwards({
        productType: product.productType,
        isPaidPurchase,
        assignedByAdmin,
        isFirstStableProductPurchase,
        isReferred: Boolean(user.referredBy),
      });
      if (spinAwards.buyerSpins > 0) {
        await tx.update(users)
          .set({ fortuneWheelSpins: sql`${users.fortuneWheelSpins} + ${spinAwards.buyerSpins}` })
          .where(eq(users.id, userId));
      }
      if (spinAwards.sponsorSpins > 0 && user.referredBy && user.referredBy !== user.referralCode) {
        await tx.update(users)
          .set({ fortuneWheelSpins: sql`${users.fortuneWheelSpins} + ${spinAwards.sponsorSpins}` })
          .where(eq(users.referralCode, user.referredBy));
      }

      return { product, userProduct, isFirstStableProductPurchase };
    });

    if (purchase.isFirstStableProductPurchase) {
      try {
        await this.processReferralCommissions(userId, purchase.product.price, productId);
      } catch (error) {
        console.error(`Referral commission processing failed after product purchase for user ${userId}:`, error);
      }
    }

    return purchase.userProduct;
  }

  async updateUserProduct(id: number, data: Partial<UserProduct>): Promise<UserProduct> {
    const [updated] = await db.update(userProducts)
      .set(data as any)
      .where(eq(userProducts.id, id))
      .returning();
    return updated;
  }

  async removeUserProduct(userId: number, productId: number): Promise<void> {
    await db.update(userProducts)
      .set({ isActive: false, isRevoked: true })
      .where(and(eq(userProducts.userId, userId), eq(userProducts.productId, productId)));
  }

  async processReferralCommissions(userId: number, amount: number, productId: number): Promise<void> {
    const user = await this.getUser(userId);
    if (!user || !user.referredBy) return;

    const settings = await this.getSettings();
    const level1Rate = parseFloat(settings.level1Commission || "27") / 100;
    const level2Rate = parseFloat(settings.level2Commission || "2") / 100;
    const level3Rate = parseFloat(settings.level3Commission || "1") / 100;

    // Level 1
    const level1User = await this.getUserByReferralCode(user.referredBy);
    if (level1User) {
      const commission = amount * level1Rate;
      await this.adjustBalance(level1User.id, "withdrawal", commission);
      await this.createReferralCommission({
        userId: level1User.id,
        fromUserId: userId,
        level: 1,
        amount: commission.toFixed(2),
        productId,
      });
      await this.createTransaction({
        userId: level1User.id,
        type: "commission",
        amount: commission.toFixed(2),
        description: `Commission niveau 1 de ${user.fullName}`,
      });

      // Level 2
      if (level1User.referredBy) {
        const level2User = await this.getUserByReferralCode(level1User.referredBy);
        if (level2User) {
          const commission2 = amount * level2Rate;
          await this.adjustBalance(level2User.id, "withdrawal", commission2);
          await this.createReferralCommission({
            userId: level2User.id,
            fromUserId: userId,
            level: 2,
            amount: commission2.toFixed(2),
            productId,
          });
          await this.createTransaction({
            userId: level2User.id,
            type: "commission",
            amount: commission2.toFixed(2),
            description: `Commission niveau 2`,
          });

          // Level 3
          if (level2User.referredBy) {
            const level3User = await this.getUserByReferralCode(level2User.referredBy);
            if (level3User) {
              const commission3 = amount * level3Rate;
              await this.adjustBalance(level3User.id, "withdrawal", commission3);
              await this.createReferralCommission({
                userId: level3User.id,
                fromUserId: userId,
                level: 3,
                amount: commission3.toFixed(2),
                productId,
              });
              await this.createTransaction({
                userId: level3User.id,
                type: "commission",
                amount: commission3.toFixed(2),
                description: `Commission niveau 3`,
              });
            }
          }
        }
      }
    }
  }

  async processEarnings(): Promise<void> {
    const activeProducts = await db.select({
      userProduct: userProducts,
      product: products,
      user: users,
    }).from(userProducts)
      .innerJoin(products, eq(userProducts.productId, products.id))
      .innerJoin(users, eq(userProducts.userId, users.id))
      .where(and(eq(userProducts.isActive, true), sql`${userProducts.daysRemaining} > 0`));

    const now = new Date();
    
    for (const { userProduct, product, user } of activeProducts) {
      try {
        const purchaseDate = userProduct.purchaseDate ? new Date(userProduct.purchaseDate) : null;
        if (!purchaseDate) continue;

        const lastEarning = userProduct.lastEarningDate ? new Date(userProduct.lastEarningDate) : purchaseDate;
        const msSincePurchase = now.getTime() - purchaseDate.getTime();
        const daysSincePurchase = Math.floor(msSincePurchase / (24 * 60 * 60 * 1000));
        const msSinceLastEarning = now.getTime() - lastEarning.getTime();
        const cyclesSinceLastEarning = Math.floor(msSinceLastEarning / (24 * 60 * 60 * 1000));
        const dailyEarnings = Number(userProduct.purchaseDailyEarnings ?? product.dailyEarnings);
        const cycleDays = Number(userProduct.purchaseCycleDays ?? product.cycleDays);
        const productName = userProduct.purchaseProductName ?? product.name;

        const totalReturn = Number(
          userProduct.purchaseTotalReturn ?? product.totalReturn ?? dailyEarnings * cycleDays,
        );
        const isStablePosition = (userProduct.purchaseProductType ?? product.productType) === "stable";
        const targetPayoutMode = isStablePosition ? "daily" : "maturity";
        const accruedSoFar = Math.min(totalReturn, Math.max(0, Number(userProduct.totalEarned || 0)));
        const prepaidEarnings = Math.min(
          totalReturn,
          Math.max(
            0,
            Number(userProduct.purchasePrepaidEarnings ?? (
              userProduct.payoutMode === "daily" ? accruedSoFar : 0
            )),
          ),
        );
        const positionCondition = and(
          eq(userProducts.id, userProduct.id),
          eq(userProducts.isActive, true),
          eq(userProducts.payoutMode, userProduct.payoutMode),
          userProduct.lastEarningDate
            ? eq(userProducts.lastEarningDate, userProduct.lastEarningDate)
            : isNull(userProducts.lastEarningDate),
        );

        if (cyclesSinceLastEarning < 1 || cycleDays < 1) {
          if (userProduct.payoutMode !== targetPayoutMode || userProduct.purchasePrepaidEarnings == null) {
            await db.update(userProducts)
              .set({
                payoutMode: targetPayoutMode,
                purchasePrepaidEarnings: prepaidEarnings,
              })
              .where(positionCondition);
          }
          continue;
        }

        const cyclesToAccrue = Math.min(cyclesSinceLastEarning, userProduct.daysRemaining);
        if (cyclesToAccrue < 1) continue;

        const newDaysRemaining = Math.max(0, userProduct.daysRemaining - cyclesToAccrue);
        const newLastEarningDate = new Date(lastEarning.getTime() + cyclesToAccrue * 24 * 60 * 60 * 1000);
        const isMature = isStablePosition && (daysSincePurchase >= cycleDays || newDaysRemaining === 0);
        const newTotalEarned = isMature
          ? totalReturn
          : Math.min(totalReturn, accruedSoFar + dailyEarnings * cyclesToAccrue);
        const dailyPayout = isStablePosition
          ? calculateDailyPayout(totalReturn, prepaidEarnings, dailyEarnings, cyclesToAccrue, isMature)
          : 0;
        const newPrepaidEarnings = Math.min(totalReturn, prepaidEarnings + dailyPayout);

        if (isStablePosition) {
          await db.transaction(async (tx) => {
            const [paidPosition] = await tx.update(userProducts)
              .set({
                payoutMode: "daily",
                purchasePrepaidEarnings: newPrepaidEarnings,
                lastEarningDate: isMature
                  ? new Date(purchaseDate.getTime() + cycleDays * 24 * 60 * 60 * 1000)
                  : newLastEarningDate,
                daysRemaining: newDaysRemaining,
                totalEarned: newTotalEarned.toFixed(2),
                isActive: !isMature,
              })
              .where(positionCondition)
              .returning({ id: userProducts.id });

            if (!paidPosition || dailyPayout <= 0) return;

            await this.adjustBalance(user.id, "withdrawal", dailyPayout, tx);
            await tx.update(users).set({
              todayEarnings: sql`${users.todayEarnings} + ${dailyPayout}`,
              totalEarnings: sql`${users.totalEarnings} + ${dailyPayout}`,
            }).where(eq(users.id, user.id));

            await tx.insert(transactions).values({
              userId: user.id,
              type: "earning",
              amount: dailyPayout.toFixed(2),
              description: `Gains journaliers — ${productName}`,
            });
          });
        } else if (daysSincePurchase >= cycleDays || newDaysRemaining === 0) {
          const maturityDate = new Date(purchaseDate.getTime() + cycleDays * 24 * 60 * 60 * 1000);
          const payoutAmount = calculateMaturityPayout(totalReturn, prepaidEarnings);
          await db.transaction(async (tx) => {
            const [completedPosition] = await tx.update(userProducts)
              .set({
                payoutMode: "maturity",
                purchasePrepaidEarnings: prepaidEarnings,
                lastEarningDate: maturityDate,
                daysRemaining: 0,
                totalEarned: totalReturn.toFixed(2),
                isActive: false,
              })
              .where(positionCondition)
              .returning({ id: userProducts.id });

            if (!completedPosition || payoutAmount <= 0) return;

            await this.adjustBalance(user.id, "withdrawal", payoutAmount, tx);
            await tx.update(users).set({
              todayEarnings: sql`${users.todayEarnings} + ${payoutAmount}`,
              totalEarnings: sql`${users.totalEarnings} + ${payoutAmount}`,
            }).where(eq(users.id, user.id));

            await tx.insert(transactions).values({
              userId: user.id,
              type: "earning",
              amount: payoutAmount.toFixed(2),
              description: `Gains à l’échéance — ${productName}`,
            });
          });
        } else {
          await db.update(userProducts)
            .set({
              payoutMode: "maturity",
              purchasePrepaidEarnings: prepaidEarnings,
              lastEarningDate: newLastEarningDate,
              daysRemaining: newDaysRemaining,
              totalEarned: newTotalEarned.toFixed(2),
            })
            .where(positionCondition);
        }
      } catch (productError) {
        console.error(`processEarnings error for product ${userProduct.id}:`, productError);
      }
    }

  }

  // Deposits
  async createDeposit(data: Partial<Deposit>): Promise<Deposit> {
    const [deposit] = await db.insert(deposits).values(data as any).returning();
    return deposit;
  }

  async getDeposit(id: number): Promise<Deposit | undefined> {
    const [deposit] = await db.select().from(deposits).where(eq(deposits.id, id));
    return deposit;
  }

  async getDepositBySendavapayReference(reference: string): Promise<Deposit | undefined> {
    const [deposit] = await db.select().from(deposits).where(eq(deposits.sendavapayReference, reference));
    return deposit;
  }

  async getDepositByDrimPayReference(reference: string): Promise<Deposit | undefined> {
    const [deposit] = await db.select().from(deposits).where(eq(deposits.drimpayReference, reference));
    return deposit;
  }

  async getDepositByDrimPayOrderId(orderId: string): Promise<Deposit | undefined> {
    const [deposit] = await db.select().from(deposits).where(eq(deposits.drimpayOrderId, orderId));
    return deposit;
  }

  async getDepositByClapaySignature(signature: string): Promise<Deposit | undefined> {
    const [deposit] = await db.select().from(deposits).where(eq(deposits.clapaySignature, signature));
    return deposit;
  }

  async getDepositByClapayTransactionId(transactionId: string): Promise<Deposit | undefined> {
    const [deposit] = await db.select().from(deposits).where(eq(deposits.clapayTransactionId, transactionId));
    return deposit;
  }

  async getDepositByInpayOutTradeNo(reference: string): Promise<Deposit | undefined> {
    const [deposit] = await db.select().from(deposits).where(eq(deposits.inpayOutTradeNo, reference));
    return deposit;
  }

  async getDepositByWestpayReference(reference: string): Promise<Deposit | undefined> {
    const [deposit] = await db.select().from(deposits).where(eq(deposits.westpayReference, reference));
    return deposit;
  }

  async getDepositByAshtechReference(reference: string): Promise<Deposit | undefined> {
    const [deposit] = await db.select().from(deposits).where(eq(deposits.ashtechReference, reference));
    return deposit;
  }

  async getDepositByAshtechTransactionId(transactionId: string): Promise<Deposit | undefined> {
    const [deposit] = await db.select().from(deposits).where(eq(deposits.ashtechTransactionId, transactionId));
    return deposit;
  }

  async getPendingAshtechDeposits(): Promise<Deposit[]> {
    return db.select().from(deposits).where(and(
      sql`${deposits.ashtechTransactionId} IS NOT NULL`,
      or(eq(deposits.status, "pending"), eq(deposits.status, "processing")),
    ));
  }

  async getPendingDrimPayDeposits(): Promise<Deposit[]> {
    return db.select().from(deposits).where(and(
      sql`${deposits.drimpayOrderId} IS NOT NULL`,
      sql`${deposits.drimpayReference} IS NOT NULL`,
      or(eq(deposits.status, "pending"), eq(deposits.status, "processing")),
    ));
  }

  async incrementDrimPayStatusCheckCount(depositId: number): Promise<number> {
    const key = `${DRIMPAY_STATUS_CHECK_SETTING_PREFIX}${depositId}`;
    const [counter] = await db.insert(platformSettings).values({
      key,
      value: "1",
      modifiedAt: new Date(),
    }).onConflictDoUpdate({
      target: platformSettings.key,
      set: {
        value: sql`(${platformSettings.value}::integer + 1)::text`,
        modifiedAt: new Date(),
      },
    }).returning({ value: platformSettings.value });
    return Number(counter.value);
  }

  async clearDrimPayStatusCheckCount(depositId: number): Promise<void> {
    const key = `${DRIMPAY_STATUS_CHECK_SETTING_PREFIX}${depositId}`;
    await db.delete(platformSettings).where(eq(platformSettings.key, key));
  }

  async incrementClapayStatusCheckCount(depositId: number): Promise<number> {
    const key = `${CLAPAY_STATUS_CHECK_SETTING_PREFIX}${depositId}`;
    const [counter] = await db.insert(platformSettings).values({
      key,
      value: "1",
      modifiedAt: new Date(),
    }).onConflictDoUpdate({
      target: platformSettings.key,
      set: {
        value: sql`(${platformSettings.value}::integer + 1)::text`,
        modifiedAt: new Date(),
      },
    }).returning({ value: platformSettings.value });
    return Number(counter.value);
  }

  async clearClapayStatusCheckCount(depositId: number): Promise<void> {
    const key = `${CLAPAY_STATUS_CHECK_SETTING_PREFIX}${depositId}`;
    await db.delete(platformSettings).where(eq(platformSettings.key, key));
  }

  async approveAndCreditDeposit(
    id: number,
    options: {
      bonusEnabled: boolean;
      bonusDay: string;
      bonusPercent: number;
      descriptionLabel?: string;
      processedBy?: number;
      allowRejected?: boolean;
    },
  ): Promise<{ deposit: Deposit; bonusAmount: number } | undefined> {
    return db.transaction(async (tx) => {
      if (options.allowRejected === true) {
        if (!options.processedBy) return undefined;
        const [approver] = await tx.select({
          isAdmin: users.isAdmin,
          isSuperAdmin: users.isSuperAdmin,
          isBanned: users.isBanned,
        }).from(users)
          .where(eq(users.id, options.processedBy))
          .for("update");
        if (!canAdminReapproveRejectedDeposit(approver)) return undefined;
      }

      const [currentDeposit] = await tx.select().from(deposits)
        .where(eq(deposits.id, id))
        .for("update");
      if (!currentDeposit) return undefined;

      const currentIsOpen =
        ["pending", "processing"].includes(currentDeposit.status) &&
        currentDeposit.processedAt === null;
      const currentIsRejected =
        options.allowRejected === true &&
        currentDeposit.status === "rejected" &&
        currentDeposit.processedAt !== null;
      if (!currentIsOpen && !currentIsRejected) return undefined;

      const [existingResubmission] = await tx.select({ id: deposits.id })
        .from(deposits)
        .where(eq(deposits.resubmittedFromDepositId, id))
        .limit(1);
      if (existingResubmission) return undefined;

      if (currentIsRejected) {
        const [priorCredit] = await tx.select({ id: transactions.id })
          .from(transactions)
          .where(and(
            eq(transactions.userId, currentDeposit.userId),
            eq(transactions.type, "deposit"),
            ilike(transactions.description, `% #${id}`),
          ))
          .limit(1);
        if (priorCredit) return undefined;
      }

      const [deposit] = await tx.update(deposits)
        .set({
          status: "approved",
          processedAt: new Date(),
          ...(options.processedBy ? { processedBy: options.processedBy } : {}),
        })
        .where(and(
          eq(deposits.id, id),
          currentIsRejected
            ? eq(deposits.status, "rejected")
            : and(inArray(deposits.status, ["pending", "processing"]), isNull(deposits.processedAt)),
        ))
        .returning();
      if (!deposit) return undefined;

      if (!await this.adjustBalance(deposit.userId, "deposit", deposit.amount, tx)) {
        throw new Error("Impossible de créditer le dépôt : utilisateur introuvable.");
      }
      await tx.update(users)
        .set({ hasDeposited: true })
        .where(eq(users.id, deposit.userId));
      await tx.insert(transactions).values({
        userId: deposit.userId,
        type: "deposit",
        amount: deposit.amount.toString(),
        description: `${options.descriptionLabel || "Dépôt RobotPay"} #${deposit.id}`,
      });

      let bonusEligibilityDate = deposit.createdAt;
      let sourceDepositId = deposit.resubmittedFromDepositId;
      while (sourceDepositId) {
        const [sourceDeposit] = await tx.select({
          createdAt: deposits.createdAt,
          resubmittedFromDepositId: deposits.resubmittedFromDepositId,
        }).from(deposits)
          .where(eq(deposits.id, sourceDepositId))
          .limit(1);
        if (!sourceDeposit) break;
        bonusEligibilityDate = sourceDeposit.createdAt;
        sourceDepositId = sourceDeposit.resubmittedFromDepositId;
      }

      const bonusAmount = options.bonusEnabled
        && isDepositBonusEligible(bonusEligibilityDate, deposit.country, options.bonusDay)
        ? calculateDepositBonusAmount(deposit.amount, options.bonusPercent)
        : 0;
      if (bonusAmount > 0) {
        if (!await this.adjustBalance(deposit.userId, "deposit", bonusAmount, tx)) {
          throw new Error("Impossible de créditer le bonus de recharge.");
        }
        await tx.insert(transactions).values({
          userId: deposit.userId,
          type: "deposit_bonus",
          amount: bonusAmount.toFixed(2),
          description: `Bonus de recharge (${options.bonusPercent} %) — dépôt #${deposit.id}`,
        });
      }

      return { deposit, bonusAmount };
    });
  }

  async claimDepositRejection(
    id: number,
    options: { processedBy?: number; clearScreenshot?: boolean } = {},
  ): Promise<Deposit | undefined> {
    const [deposit] = await db.update(deposits)
      .set({
        status: "rejected",
        processedAt: new Date(),
        ...(options.processedBy ? { processedBy: options.processedBy } : {}),
        ...(options.clearScreenshot ? { screenshot: null } : {}),
      })
      .where(and(
        eq(deposits.id, id),
        inArray(deposits.status, ["pending", "processing"]),
        isNull(deposits.processedAt),
      ))
      .returning();
    return deposit;
  }

  async getDeposits(status?: string): Promise<(Deposit & { user: User })[]> {
    let query = db.select({
      deposit: deposits,
      user: users,
    }).from(deposits)
      .innerJoin(users, eq(deposits.userId, users.id))
      .orderBy(desc(deposits.createdAt));
    
    if (status && status !== "all") {
      query = query.where(eq(deposits.status, status)) as any;
    }
    
    const result = await query;
    return result.map(r => ({ ...r.deposit, user: r.user }));
  }

  async getUserDeposits(userId: number): Promise<Deposit[]> {
    return await db.select().from(deposits).where(eq(deposits.userId, userId)).orderBy(desc(deposits.createdAt));
  }

  async resubmitFailedDeposit(
    userId: number,
    depositId: number,
    description: string,
    screenshot: string,
  ): Promise<
    | { status: "created"; source: Deposit; deposit: Deposit }
    | { status: "not_found" }
    | { status: "not_eligible" }
    | { status: "already_submitted" }
  > {
    return db.transaction(async (tx) => {
      const [source] = await tx.select().from(deposits)
        .where(and(
          eq(deposits.id, depositId),
          eq(deposits.userId, userId),
        ))
        .for("update");
      if (!source) return { status: "not_found" };

      if (!canResubmitDeposit(source.status)) {
        return { status: "not_eligible" };
      }

      const [existing] = await tx.select({ id: deposits.id })
        .from(deposits)
        .where(eq(deposits.resubmittedFromDepositId, source.id))
        .limit(1);
      if (existing) return { status: "already_submitted" };

      const [deposit] = await tx.insert(deposits).values({
        userId: source.userId,
        amount: source.amount,
        accountName: source.accountName,
        accountNumber: source.accountNumber,
        country: source.country,
        paymentMethod: source.paymentMethod,
        paymentChannelId: source.paymentChannelId,
        paymentNumberId: source.paymentNumberId,
        channelName: source.channelName,
        screenshot,
        paymentMessage: description,
        reference: source.reference,
        status: "pending",
        resubmittedFromDepositId: source.id,
      }).returning();

      return { status: "created", source, deposit };
    });
  }

  async updateDeposit(id: number, data: Partial<Deposit>): Promise<Deposit> {
    if (data.status === "approved" || data.status === "rejected") {
      throw new Error("Les statuts finaux doivent passer par la validation atomique du dépôt.");
    }
    if ("processedAt" in data || "processedBy" in data) {
      throw new Error("Les informations de traitement doivent passer par la validation atomique du dépôt.");
    }
    const conditions = [eq(deposits.id, id)];
    if (data.status !== undefined) {
      if (data.status !== "pending" && data.status !== "processing") {
        throw new Error("Statut de dépôt invalide.");
      }
      conditions.push(
        inArray(deposits.status, ["pending", "processing"]),
        isNull(deposits.processedAt),
      );
    }
    const [deposit] = await db.update(deposits)
      .set(data)
      .where(and(...conditions))
      .returning();
    if (!deposit) throw new Error("Dépôt introuvable ou déjà traité.");
    return deposit;
  }

  async reopenSendavapayDepositForRetry(
    id: number,
    userId: number,
    paymentToken: string,
  ): Promise<Deposit | undefined> {
    const [deposit] = await db.update(deposits)
      .set({ status: "processing", processedAt: null, processedBy: null })
      .where(and(
        eq(deposits.id, id),
        eq(deposits.userId, userId),
        eq(deposits.sendavapayToken, paymentToken),
        or(
          inArray(deposits.status, ["pending", "processing"]),
          and(eq(deposits.status, "rejected"), isNull(deposits.processedBy)),
        ),
      ))
      .returning();
    return deposit;
  }

  async cleanupDepositScreenshots(): Promise<void> {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await db.update(deposits)
      .set({ screenshot: null })
      .where(
        and(
          sql`${deposits.screenshot} IS NOT NULL`,
          or(
            and(eq(deposits.status, "approved"), lte(deposits.processedAt, cutoff)),
            and(eq(deposits.status, "rejected"), lte(deposits.processedAt, cutoff)),
          )
        )
      );
  }

  async processDepositReferralCommissions(userId: number, amount: number): Promise<void> {
    const user = await this.getUser(userId);
    if (!user || !user.referredBy) return;

    const settings = await this.getSettings();
    const level1Rate = parseFloat(settings.depositCommissionLevel1 || "5") / 100;
    const level2Rate = parseFloat(settings.depositCommissionLevel2 || "2") / 100;
    const level3Rate = parseFloat(settings.depositCommissionLevel3 || "1") / 100;

    const level1User = await this.getUserByReferralCode(user.referredBy);
    if (level1User) {
      const commission = Math.round(amount * level1Rate);
      if (commission > 0) {
        await this.adjustBalance(level1User.id, "withdrawal", commission);
        await this.createTransaction({
          userId: level1User.id,
          type: "deposit_commission",
          amount: commission.toString(),
          description: `Commission depot niveau 1`,
        });
      }

      if (level1User.referredBy) {
        const level2User = await this.getUserByReferralCode(level1User.referredBy);
        if (level2User) {
          const comm2 = Math.round(amount * level2Rate);
          if (comm2 > 0) {
            await this.adjustBalance(level2User.id, "withdrawal", comm2);
            await this.createTransaction({
              userId: level2User.id,
              type: "deposit_commission",
              amount: comm2.toString(),
              description: `Commission depot niveau 2`,
            });
          }

          if (level2User.referredBy) {
            const level3User = await this.getUserByReferralCode(level2User.referredBy);
            if (level3User) {
              const comm3 = Math.round(amount * level3Rate);
              if (comm3 > 0) {
                await this.adjustBalance(level3User.id, "withdrawal", comm3);
                await this.createTransaction({
                  userId: level3User.id,
                  type: "deposit_commission",
                  amount: comm3.toString(),
                  description: `Commission depot niveau 3`,
                });
              }
            }
          }
        }
      }
    }
  }

  // Withdrawals
  async createWithdrawal(data: Partial<Withdrawal>): Promise<Withdrawal> {
    const [withdrawal] = await db.insert(withdrawals).values(data as any).returning();
    return withdrawal;
  }

  async reserveWithdrawal(
    userId: number,
    amount: number,
    data: Partial<Withdrawal>,
  ): Promise<Withdrawal | undefined> {
    return db.transaction(async (tx) => {
      if (!await this.adjustBalance(userId, "withdrawal", -amount, tx)) return undefined;
      const [withdrawal] = await tx.insert(withdrawals).values({
        ...data,
        userId,
        amount,
      } as any).returning();
      return withdrawal;
    });
  }

  async getWithdrawals(status?: string): Promise<(Withdrawal & { user: User })[]> {
    let query = db.select({
      withdrawal: withdrawals,
      user: users,
    }).from(withdrawals)
      .innerJoin(users, eq(withdrawals.userId, users.id))
      .orderBy(desc(withdrawals.createdAt));
    
    if (status && status !== "all") {
      query = query.where(eq(withdrawals.status, status)) as any;
    }
    
    const result = await query;
    return result.map(r => ({ ...r.withdrawal, user: r.user }));
  }

  async getUserWithdrawals(userId: number): Promise<Withdrawal[]> {
    return await db.select().from(withdrawals).where(eq(withdrawals.userId, userId)).orderBy(desc(withdrawals.createdAt));
  }

  async getUserWithdrawalProofIds(userId: number): Promise<number[]> {
    const proofs = await db.select({ withdrawalId: withdrawalProofs.withdrawalId })
      .from(withdrawalProofs)
      .where(eq(withdrawalProofs.userId, userId));
    return proofs.map((proof) => proof.withdrawalId);
  }

  async getPublishedWithdrawalProofs(
    limit: number,
    offset: number,
  ): Promise<Array<
    Pick<WithdrawalProof, "id" | "comment" | "screenshot" | "createdAt"> & { maskedPhone: string }
  >> {
    const proofs = await db.select({
      id: withdrawalProofs.id,
      comment: withdrawalProofs.comment,
      screenshot: withdrawalProofs.screenshot,
      createdAt: withdrawalProofs.createdAt,
      phone: users.phone,
    }).from(withdrawalProofs)
      .innerJoin(users, eq(withdrawalProofs.userId, users.id))
      .where(eq(withdrawalProofs.status, "approved"))
      .orderBy(desc(withdrawalProofs.createdAt), desc(withdrawalProofs.id))
      .limit(limit + 1)
      .offset(offset);

    return proofs.map(({ phone, ...proof }) => ({
      ...proof,
      maskedPhone: maskPublicPhoneNumber(phone),
    }));
  }

  async getPendingWithdrawalProofs(): Promise<Array<
    Pick<WithdrawalProof, "id" | "userId" | "comment" | "screenshot" | "createdAt"> & { userName: string }
  >> {
    return db.select({
      id: withdrawalProofs.id,
      userId: withdrawalProofs.userId,
      comment: withdrawalProofs.comment,
      screenshot: withdrawalProofs.screenshot,
      createdAt: withdrawalProofs.createdAt,
      userName: users.fullName,
    }).from(withdrawalProofs)
      .innerJoin(users, eq(withdrawalProofs.userId, users.id))
      .where(eq(withdrawalProofs.status, "pending"))
      .orderBy(asc(withdrawalProofs.createdAt), asc(withdrawalProofs.id));
  }

  async reviewWithdrawalProof(
    proofId: number,
    adminId: number,
    decision: "approved" | "rejected",
    rewardAmount?: number,
  ): Promise<{ proof: WithdrawalProof; balance: string } | undefined> {
    if (
      decision === "approved" &&
      (!Number.isSafeInteger(rewardAmount) || rewardAmount! < 1 || rewardAmount! > 10_000_000)
    ) {
      throw new Error("Montant de récompense invalide.");
    }

    return db.transaction(async (tx) => {
      const [proof] = await tx.select().from(withdrawalProofs)
        .where(eq(withdrawalProofs.id, proofId))
        .for("update");
      if (!proof || proof.status !== "pending") return undefined;

      const [reviewedProof] = await tx.update(withdrawalProofs)
        .set({
          status: decision,
          rewardAmount: decision === "approved" ? rewardAmount! : null,
          reviewedAt: new Date(),
          reviewedBy: adminId,
        })
        .where(and(
          eq(withdrawalProofs.id, proofId),
          eq(withdrawalProofs.status, "pending"),
        ))
        .returning();
      if (!reviewedProof) return undefined;

      if (decision === "rejected") {
        const [user] = await tx.select({ balance: users.balance })
          .from(users)
          .where(eq(users.id, proof.userId));
        return { proof: reviewedProof, balance: user?.balance ?? "0" };
      }

      const credited = await this.adjustBalance(proof.userId, "withdrawal", rewardAmount!, tx);
      if (!credited) throw new Error("Impossible de créditer la récompense.");
      const [user] = await tx.select({ balance: users.balance })
        .from(users)
        .where(eq(users.id, proof.userId));
      if (!user) throw new Error("Utilisateur introuvable.");

      await tx.insert(transactions).values({
        userId: proof.userId,
        type: "withdrawal_proof_reward",
        amount: rewardAmount!.toString(),
        description: "Récompense pour le partage d’une preuve de retrait",
      });
      return { proof: reviewedProof, balance: user.balance };
    });
  }

  async submitWithdrawalProof(
    userId: number,
    withdrawalId: number,
    comment: string,
    screenshot: string,
  ): Promise<WithdrawalProof> {
    return db.transaction(async (tx) => {
      const [withdrawal] = await tx.select({
        userId: withdrawals.userId,
        status: withdrawals.status,
      }).from(withdrawals)
        .where(eq(withdrawals.id, withdrawalId))
        .for("update");

      if (!withdrawal || withdrawal.userId !== userId) {
        throw new Error("Retrait introuvable.");
      }
      if (!["approved", "completed"].includes(withdrawal.status.toLowerCase())) {
        throw new Error("La preuve est disponible uniquement pour un retrait validé.");
      }

      const [existingProof] = await tx.select({ id: withdrawalProofs.id })
        .from(withdrawalProofs)
        .where(eq(withdrawalProofs.withdrawalId, withdrawalId));
      if (existingProof) throw new Error("Une preuve a déjà été publiée pour ce retrait.");

      const [proof] = await tx.insert(withdrawalProofs).values({
        userId,
        withdrawalId,
        comment,
        screenshot,
      }).returning();
      return proof;
    });
  }

  async getWithdrawal(id: number): Promise<Withdrawal | undefined> {
    const [withdrawal] = await db.select().from(withdrawals).where(eq(withdrawals.id, id));
    return withdrawal;
  }

  async getWithdrawalByInpayOutTradeNo(reference: string): Promise<Withdrawal | undefined> {
    const [withdrawal] = await db.select().from(withdrawals).where(eq(withdrawals.inpayOutTradeNo, reference));
    return withdrawal;
  }

  async getWithdrawalByDrimPayReference(reference: string): Promise<Withdrawal | undefined> {
    const [withdrawal] = await db.select().from(withdrawals).where(or(
      eq(withdrawals.drimpayReference, reference),
      eq(withdrawals.drimpayExternalRef, reference),
    ));
    return withdrawal;
  }

  async getWithdrawalByClapaySignature(signature: string): Promise<Withdrawal | undefined> {
    const [withdrawal] = await db.select().from(withdrawals).where(eq(withdrawals.clapaySignature, signature));
    return withdrawal;
  }

  async getWithdrawalByClapayTransactionId(transactionId: string): Promise<Withdrawal | undefined> {
    const [withdrawal] = await db.select().from(withdrawals).where(eq(withdrawals.clapayTransactionId, transactionId));
    return withdrawal;
  }

  async claimClapayWithdrawal(id: number, transactionId: string): Promise<Withdrawal | undefined> {
    const [withdrawal] = await db.update(withdrawals)
      .set({
        status: "processing",
        clapayTransactionId: transactionId,
        clapaySignature: null,
      })
      .where(and(
        eq(withdrawals.id, id),
        eq(withdrawals.status, "pending"),
        isNull(withdrawals.clapayTransactionId),
      ))
      .returning();
    return withdrawal;
  }

  async releaseClapayWithdrawal(id: number, transactionId: string): Promise<Withdrawal | undefined> {
    const [withdrawal] = await db.update(withdrawals)
      .set({ status: "pending", clapayTransactionId: null, clapaySignature: null })
      .where(and(
        eq(withdrawals.id, id),
        eq(withdrawals.status, "processing"),
        eq(withdrawals.clapayTransactionId, transactionId),
        isNull(withdrawals.clapaySignature),
      ))
      .returning();
    return withdrawal;
  }

  async claimDrimPayWithdrawal(id: number, externalRef: string): Promise<Withdrawal | undefined> {
    const [withdrawal] = await db.update(withdrawals)
      .set({ status: "processing", drimpayExternalRef: externalRef, drimpayReference: null })
      .where(and(
        eq(withdrawals.id, id),
        eq(withdrawals.status, "pending"),
        isNull(withdrawals.drimpayExternalRef),
      ))
      .returning();
    return withdrawal;
  }

  async releaseDrimPayWithdrawal(id: number, externalRef: string): Promise<Withdrawal | undefined> {
    const [withdrawal] = await db.update(withdrawals)
      .set({ status: "pending", drimpayExternalRef: null, drimpayReference: null })
      .where(and(
        eq(withdrawals.id, id),
        eq(withdrawals.status, "processing"),
        eq(withdrawals.drimpayExternalRef, externalRef),
      ))
      .returning();
    return withdrawal;
  }

  async claimPpayProsWithdrawal(id: number, merchantOrderNo: string): Promise<Withdrawal | undefined> {
    const [withdrawal] = await db.update(withdrawals)
      .set({ status: "processing", omnipayReference: merchantOrderNo, omnipayId: null })
      .where(and(
        eq(withdrawals.id, id),
        eq(withdrawals.status, "pending"),
        isNull(withdrawals.omnipayReference),
      ))
      .returning();
    return withdrawal;
  }

  async releasePpayProsWithdrawal(id: number, merchantOrderNo: string): Promise<Withdrawal | undefined> {
    const [withdrawal] = await db.update(withdrawals)
      .set({ status: "pending", omnipayReference: null, omnipayId: null })
      .where(and(
        eq(withdrawals.id, id),
        eq(withdrawals.status, "processing"),
        eq(withdrawals.omnipayReference, merchantOrderNo),
      ))
      .returning();
    return withdrawal;
  }

  async updateWithdrawal(id: number, data: Partial<Withdrawal>): Promise<Withdrawal> {
    if (data.status === "approved" || data.status === "rejected") {
      throw new Error("Les statuts finaux doivent passer par la validation atomique du retrait.");
    }
    if ("processedAt" in data || "processedBy" in data) {
      throw new Error("Les informations de traitement doivent passer par la validation atomique du retrait.");
    }
    const conditions = [eq(withdrawals.id, id)];
    if (data.status !== undefined) {
      if (data.status !== "processing") {
        throw new Error("Statut de retrait invalide.");
      }
      conditions.push(inArray(withdrawals.status, ["pending", "processing"]));
    }
    const [withdrawal] = await db.update(withdrawals)
      .set(data)
      .where(and(...conditions))
      .returning();
    if (!withdrawal) throw new Error("Retrait introuvable ou déjà traité.");
    return withdrawal;
  }

  async claimWithdrawalFinalization(
    id: number,
    status: "approved" | "rejected",
    processedBy?: number,
    allowProcessing = true,
  ): Promise<Withdrawal | undefined> {
    return db.transaction(async (tx) => {
      const [withdrawal] = await tx.update(withdrawals)
        .set({
          status,
          processedAt: new Date(),
          ...(processedBy ? { processedBy } : {}),
        })
        .where(and(
          eq(withdrawals.id, id),
          inArray(withdrawals.status, allowProcessing ? ["pending", "processing"] : ["pending"]),
        ))
        .returning();
      if (!withdrawal) return undefined;

      if (status === "rejected") {
        if (!await this.adjustBalance(withdrawal.userId, "withdrawal", withdrawal.amount, tx)) {
          throw new Error("Impossible de rembourser le retrait : utilisateur introuvable.");
        }
        await tx.insert(transactions).values({
          userId: withdrawal.userId,
          type: "withdrawal_refund",
          amount: withdrawal.amount.toString(),
          description: `Remboursement retrait #${withdrawal.id}`,
        });
      }
      return withdrawal;
    });
  }

  async getUserWithdrawalCountToday(userId: number): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(withdrawals)
      .where(and(
        eq(withdrawals.userId, userId),
        gte(withdrawals.createdAt, today)
      ));
    
    return result[0]?.count || 0;
  }

  // Wallets
  async getWallets(userId: number): Promise<WithdrawalWallet[]> {
    return await db.select().from(withdrawalWallets).where(eq(withdrawalWallets.userId, userId));
  }

  async createWallet(data: Partial<WithdrawalWallet>): Promise<WithdrawalWallet> {
    const userId = data.userId!;
    const existingWallets = await this.getWallets(userId);
    const existing = existingWallets.find((wallet) => wallet.isDefault) ?? existingWallets[0];

    if (existing) {
      const [wallet] = await db.update(withdrawalWallets)
        .set({
          accountName: data.accountName!,
          accountNumber: data.accountNumber!,
          paymentMethod: data.paymentMethod!,
          country: data.country!,
          isDefault: true,
        })
        .where(and(
          eq(withdrawalWallets.id, existing.id),
          eq(withdrawalWallets.userId, userId),
        ))
        .returning();

      if (!wallet) throw new Error("Compte de retrait introuvable");

      await db.update(withdrawalWallets)
        .set({ isDefault: false })
        .where(and(
          eq(withdrawalWallets.userId, userId),
          ne(withdrawalWallets.id, existing.id),
        ));

      return wallet;
    }

    const [wallet] = await db.insert(withdrawalWallets)
      .values({ ...data, isDefault: true } as any)
      .returning();
    return wallet;
  }

  async deleteWallet(userId: number, id: number): Promise<boolean> {
    const deleted = await db.delete(withdrawalWallets)
      .where(and(
        eq(withdrawalWallets.id, id),
        eq(withdrawalWallets.userId, userId),
      ))
      .returning({ id: withdrawalWallets.id });
    return deleted.length > 0;
  }

  async setDefaultWallet(userId: number, walletId: number): Promise<boolean> {
    return db.transaction(async (tx) => {
      const [ownedWallet] = await tx.select({ id: withdrawalWallets.id })
        .from(withdrawalWallets)
        .where(and(
          eq(withdrawalWallets.id, walletId),
          eq(withdrawalWallets.userId, userId),
        ))
        .limit(1);
      if (!ownedWallet) return false;

      await tx.update(withdrawalWallets)
        .set({ isDefault: false })
        .where(eq(withdrawalWallets.userId, userId));
      await tx.update(withdrawalWallets)
        .set({ isDefault: true })
        .where(and(
          eq(withdrawalWallets.id, walletId),
          eq(withdrawalWallets.userId, userId),
        ));
      return true;
    });
  }

  async getDefaultWallet(userId: number): Promise<WithdrawalWallet | undefined> {
    const [wallet] = await db.select().from(withdrawalWallets)
      .where(and(eq(withdrawalWallets.userId, userId), eq(withdrawalWallets.isDefault, true)));
    return wallet || undefined;
  }

  // Payment Channels
  async getPaymentChannels(): Promise<PaymentChannel[]> {
    return await db.select().from(paymentChannels);
  }

  async getActivePaymentChannels(): Promise<PaymentChannel[]> {
    return await db.select().from(paymentChannels).where(eq(paymentChannels.isActive, true));
  }

  async getPaymentChannel(id: number): Promise<PaymentChannel | undefined> {
    const [channel] = await db.select().from(paymentChannels).where(eq(paymentChannels.id, id));
    return channel || undefined;
  }

  async createPaymentChannel(data: Partial<PaymentChannel>): Promise<PaymentChannel> {
    const [channel] = await db.insert(paymentChannels).values(data as any).returning();
    return channel;
  }

  async updatePaymentChannel(id: number, data: Partial<PaymentChannel>): Promise<PaymentChannel> {
    const [channel] = await db.update(paymentChannels).set({ ...data, modifiedAt: new Date() }).where(eq(paymentChannels.id, id)).returning();
    return channel;
  }

  async deletePaymentChannel(id: number): Promise<void> {
    await db.delete(paymentChannels).where(eq(paymentChannels.id, id));
  }

  // Referrals
  async getReferrals(userId: number, level: number): Promise<User[]> {
    const user = await this.getUser(userId);
    if (!user) return [];

    if (level === 1) {
      return await db.select().from(users).where(eq(users.referredBy, user.referralCode));
    }
    
    // For level 2 and 3, we need recursive queries
    const level1 = await this.getReferrals(userId, 1);
    if (level === 2) {
      const level2: User[] = [];
      for (const l1 of level1) {
        const refs = await db.select().from(users).where(eq(users.referredBy, l1.referralCode));
        level2.push(...refs);
      }
      return level2;
    }
    
    if (level === 3) {
      const level2 = await this.getReferrals(userId, 2);
      const level3: User[] = [];
      for (const l2 of level2) {
        const refs = await db.select().from(users).where(eq(users.referredBy, l2.referralCode));
        level3.push(...refs);
      }
      return level3;
    }
    
    return [];
  }

  async createReferralCommission(data: Partial<ReferralCommission>): Promise<ReferralCommission> {
    const [commission] = await db.insert(referralCommissions).values(data as any).returning();
    return commission;
  }

  async getUserCommissions(userId: number): Promise<number> {
    const result = await db.select({ total: sql<string>`COALESCE(SUM(${referralCommissions.amount}), 0)` })
      .from(referralCommissions)
      .where(eq(referralCommissions.userId, userId));
    return parseFloat(result[0]?.total || "0");
  }

  async getTeamStatsSimple(userId: number): Promise<{ level1Count: number; level2Count: number; level3Count: number; totalCommission: number }> {
    const user = await this.getUser(userId);
    if (!user) return { level1Count: 0, level2Count: 0, level3Count: 0, totalCommission: 0 };

    const level1Result = await db.select({ count: sql<number>`count(*)` })
      .from(users)
      .where(eq(users.referredBy, user.referralCode));
    const level1Count = Number(level1Result[0]?.count || 0);

    let level2Count = 0;
    let level3Count = 0;
    
    if (level1Count > 0) {
      const level1Codes = await db.select({ code: users.referralCode })
        .from(users)
        .where(eq(users.referredBy, user.referralCode));
      
      if (level1Codes.length > 0) {
        const level2Result = await db.select({ count: sql<number>`count(*)` })
          .from(users)
          .where(sql`${users.referredBy} IN (${sql.join(level1Codes.map(u => sql`${u.code}`), sql`, `)})`);
        level2Count = Number(level2Result[0]?.count || 0);
        
        if (level2Count > 0) {
          const level2Codes = await db.select({ code: users.referralCode })
            .from(users)
            .where(sql`${users.referredBy} IN (${sql.join(level1Codes.map(u => sql`${u.code}`), sql`, `)})`);
          
          if (level2Codes.length > 0) {
            const level3Result = await db.select({ count: sql<number>`count(*)` })
              .from(users)
              .where(sql`${users.referredBy} IN (${sql.join(level2Codes.map(u => sql`${u.code}`), sql`, `)})`);
            level3Count = Number(level3Result[0]?.count || 0);
          }
        }
      }
    }

    const commResult = await db.select({ total: sql<string>`COALESCE(SUM(${referralCommissions.amount}), 0)` })
      .from(referralCommissions)
      .where(eq(referralCommissions.userId, userId));
    const totalCommission = parseFloat(commResult[0]?.total || "0");

    return { level1Count, level2Count, level3Count, totalCommission };
  }

  async getTeamStats(userId: number): Promise<{ level1Count: number; level2Count: number; level3Count: number; totalCommission: number; level1Commission: number; level2Commission: number; level3Commission: number; level1Invested: number; level2Invested: number; level3Invested: number; level1Recharged: number; teamRechargeAmount: number; level1RechargeAmount: number; level2RechargeAmount: number; level3RechargeAmount: number }> {
    const level1 = await this.getReferrals(userId, 1);
    const level2 = await this.getReferrals(userId, 2);
    const level3 = await this.getReferrals(userId, 3);
    const totalCommission = await this.getUserCommissions(userId);
    const [level1Deposits, level2Deposits, level3Deposits] = await Promise.all([
      getApprovedDepositSummary(level1.map((u) => u.id)),
      getApprovedDepositSummary(level2.map((u) => u.id)),
      getApprovedDepositSummary(level3.map((u) => u.id)),
    ]);

    const getCommissionByLevel = async (level: number) => {
      const result = await db.select({ total: sql<string>`COALESCE(SUM(${referralCommissions.amount}), 0)` })
        .from(referralCommissions)
        .where(and(eq(referralCommissions.userId, userId), eq(referralCommissions.level, level)));
      return parseFloat(result[0]?.total || "0");
    };

    const countInvested = async (userList: User[]) => {
      let count = 0;
      for (const u of userList) {
        if (u.hasActiveProduct) count++;
      }
      return count;
    };

    const countRecharged = async (userList: User[]) => {
      let count = 0;
      for (const u of userList) {
        const userDeposits = await db.select().from(deposits)
          .where(and(eq(deposits.userId, u.id), eq(deposits.status, "approved")));
        if (userDeposits.length > 0) count++;
      }
      return count;
    };

    return {
      level1Count: level1.length,
      level2Count: level2.length,
      level3Count: level3.length,
      totalCommission,
      level1Commission: await getCommissionByLevel(1),
      level2Commission: await getCommissionByLevel(2),
      level3Commission: await getCommissionByLevel(3),
      level1Invested: await countInvested(level1),
      level2Invested: await countInvested(level2),
      level3Invested: await countInvested(level3),
      level1Recharged: await countRecharged(level1),
      teamRechargeAmount: level1Deposits.amount + level2Deposits.amount + level3Deposits.amount,
      level1RechargeAmount: level1Deposits.amount,
      level2RechargeAmount: level2Deposits.amount,
      level3RechargeAmount: level3Deposits.amount,
    };
  }

  async getDetailedTeam(userId: number): Promise<any> {
    const level1 = await this.getReferrals(userId, 1);
    const level2 = await this.getReferrals(userId, 2);
    const level3 = await this.getReferrals(userId, 3);
    const teamMembers = [...level1, ...level2, ...level3];
    const teamReferralCodes = Array.from(new Set(teamMembers.map((member) => member.referralCode)));
    const directReferralRows = teamReferralCodes.length > 0
      ? await db.select({ referredBy: users.referredBy })
          .from(users)
          .where(inArray(users.referredBy, teamReferralCodes))
      : [];
    const directReferralCounts = buildDirectReferralCounts(teamReferralCodes, directReferralRows);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfTomorrow = new Date(startOfToday);
    startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);
    const [level1DailyDeposits, level2DailyDeposits, level3DailyDeposits] = await Promise.all([
      getApprovedDepositSummary(level1.map((u) => u.id), startOfToday, startOfTomorrow),
      getApprovedDepositSummary(level2.map((u) => u.id), startOfToday, startOfTomorrow),
      getApprovedDepositSummary(level3.map((u) => u.id), startOfToday, startOfTomorrow),
    ]);

    const enrichUser = async (user: User) => {
      const userProductsList = await db.select({ 
        productName: products.name,
        productPrice: products.price,
        purchaseDate: userProducts.purchaseDate,
        isActive: userProducts.isActive,
      })
      .from(userProducts)
      .innerJoin(products, eq(userProducts.productId, products.id))
      .where(eq(userProducts.userId, user.id));
      
      const totalInvested = userProductsList
        .filter(p => !p.isActive || p.isActive)
        .reduce((sum, p) => sum + p.productPrice, 0);

      return {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        country: user.country,
        balance: user.balance,
        hasActiveProduct: user.hasActiveProduct,
        hasDeposited: user.hasDeposited,
        createdAt: user.createdAt,
        totalInvested,
        directReferralCount: directReferralCounts.get(user.referralCode) ?? 0,
        products: userProductsList,
      };
    };

    const level1Details = await Promise.all(level1.map(enrichUser));
    const level2Details = await Promise.all(level2.map(enrichUser));
    const level3Details = await Promise.all(level3.map(enrichUser));

    return {
      level1: level1Details,
      level2: level2Details,
      level3: level3Details,
      totalLevel1Invested: level1Details.reduce((sum, u) => sum + u.totalInvested, 0),
      totalLevel2Invested: level2Details.reduce((sum, u) => sum + u.totalInvested, 0),
      totalLevel3Invested: level3Details.reduce((sum, u) => sum + u.totalInvested, 0),
      level1DailyRechargeAmount: level1DailyDeposits.amount,
      level2DailyRechargeAmount: level2DailyDeposits.amount,
      level3DailyRechargeAmount: level3DailyDeposits.amount,
      level1DailyRechargeCount: level1DailyDeposits.count,
      level2DailyRechargeCount: level2DailyDeposits.count,
      level3DailyRechargeCount: level3DailyDeposits.count,
    };
  }

  // Tasks
  async getTasks(): Promise<Task[]> {
    const activeTasks = await db.select().from(tasks).where(eq(tasks.isActive, true)).orderBy(tasks.sortOrder);
    return activeTasks.filter(task => task.name.startsWith(INVITATION_TASK_KEY_PREFIX));
  }

  async updateInvitationTask(
    id: number,
    data: Pick<Task, "description" | "requiredInvites" | "reward">,
  ): Promise<Task | undefined> {
    const [existing] = await db.select({
      name: tasks.name,
      isActive: tasks.isActive,
    }).from(tasks).where(eq(tasks.id, id)).limit(1);
    if (!existing?.isActive || !existing.name.startsWith(INVITATION_TASK_KEY_PREFIX)) return undefined;

    const [updated] = await db.update(tasks)
      .set(data)
      .where(and(eq(tasks.id, id), eq(tasks.isActive, true)))
      .returning();
    return updated;
  }

  async archiveInvitationTask(id: number): Promise<Task | undefined> {
    const [existing] = await db.select({
      name: tasks.name,
      isActive: tasks.isActive,
    }).from(tasks).where(eq(tasks.id, id)).limit(1);
    if (!existing?.isActive || !existing.name.startsWith(INVITATION_TASK_KEY_PREFIX)) return undefined;

    const [archived] = await db.update(tasks)
      .set({ isActive: false })
      .where(and(eq(tasks.id, id), eq(tasks.isActive, true)))
      .returning();
    return archived;
  }

  async getTasksWithStatus(userId: number): Promise<(Task & { isCompleted: boolean; canClaim: boolean; currentInvites: number })[]> {
    const allTasks = await this.getTasks();
    const user = await this.getUser(userId);
    if (!user) return [];

    const level1Refs = await this.getReferrals(userId, 1);
    const referralIds = level1Refs.map(ref => ref.id);
    let currentInvites = 0;

    if (referralIds.length > 0) {
      const approvedDepositRows = await db.selectDistinct({ userId: deposits.userId })
        .from(deposits)
        .where(and(
          inArray(deposits.userId, referralIds),
          eq(deposits.status, "approved"),
        ));
      const purchasedProductRows = await db.selectDistinct({
        userId: userProducts.userId,
        purchaseProductType: userProducts.purchaseProductType,
        productType: products.productType,
        purchasePrice: userProducts.purchasePrice,
        productPrice: products.price,
        isFree: products.isFree,
        assignedByAdmin: userProducts.assignedByAdmin,
      })
        .from(userProducts)
        .innerJoin(products, eq(userProducts.productId, products.id))
        .where(inArray(userProducts.userId, referralIds));

      currentInvites = countQualifiedDirectReferrals(
        level1Refs,
        approvedDepositRows.map(row => row.userId),
        purchasedProductRows,
      );
    }

    const completedTasks = await db.select().from(userTasks).where(eq(userTasks.userId, userId));
    const completedIds = new Set(completedTasks.map(t => t.taskId));

    return allTasks.map(task => ({
      ...task,
      isCompleted: completedIds.has(task.id),
      canClaim: !completedIds.has(task.id) && currentInvites >= task.requiredInvites,
      currentInvites: currentInvites,
    }));
  }

  async claimTask(userId: number, taskId: number): Promise<void> {
    await db.transaction(async tx => {
      const [user] = await tx.select({ balance: users.balance })
        .from(users)
        .where(eq(users.id, userId))
        .for("update");
      if (!user) throw new Error("Utilisateur non trouvé");

      const tasksStatus = await this.getTasksWithStatus(userId);
      const taskStatus = tasksStatus.find(task => task.id === taskId);

      if (!taskStatus) throw new Error("Tâche non trouvée");
      if (taskStatus.isCompleted) throw new Error("Tâche déjà réclamée");
      if (!taskStatus.canClaim) throw new Error("Conditions non remplies : recharge approuvée et achat d'un produit à gains quotidiens requis");

      await tx.insert(userTasks).values({ userId, taskId });

      await this.adjustBalance(userId, "withdrawal", taskStatus.reward, tx);

      await tx.insert(transactions).values({
        userId,
        type: "task_reward",
        amount: taskStatus.reward.toString(),
        description: `Récompense d'invitation — ${taskStatus.requiredInvites} membres de niveau 1`,
      });
    });
  }

  // Transactions
  async createTransaction(data: Partial<Transaction>): Promise<Transaction> {
    const [transaction] = await db.insert(transactions).values(data as any).returning();
    return transaction;
  }

  async getUserTransactions(userId: number): Promise<Transaction[]> {
    return await db.select().from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.createdAt));
  }

  // Settings
  async getSetting(key: string): Promise<string | null> {
    const [setting] = await db.select().from(platformSettings).where(eq(platformSettings.key, key));
    return setting?.value || null;
  }

  async getSettings(): Promise<Record<string, string>> {
    const allSettings = await db.select().from(platformSettings);
    const result: Record<string, string> = {};
    for (const s of allSettings) {
      if (
        s.key.startsWith(DRIMPAY_STATUS_CHECK_SETTING_PREFIX) ||
        s.key.startsWith(CLAPAY_STATUS_CHECK_SETTING_PREFIX)
      ) continue;
      result[s.key] = s.value;
    }
    return result;
  }

  async setSetting(key: string, value: string, modifiedBy?: number): Promise<void> {
    const existing = await db.select().from(platformSettings).where(eq(platformSettings.key, key));
    if (existing.length > 0) {
      await db.update(platformSettings).set({ value, modifiedBy, modifiedAt: new Date() }).where(eq(platformSettings.key, key));
    } else {
      await db.insert(platformSettings).values({ key, value, modifiedBy, modifiedAt: new Date() });
    }
  }

  private async getWeeklyTeamBonusCursor(tx: any, lockForUpdate = false): Promise<Date | null> {
    const query = tx.select()
      .from(platformSettings)
      .where(eq(platformSettings.key, WEEKLY_TEAM_BONUS_CURSOR_SETTING));
    const [cursorSetting] = lockForUpdate ? await query.for("update") : await query;
    if (!cursorSetting) return null;
    const cursor = cursorSetting?.value ? new Date(cursorSetting.value) : null;
    if (!cursor || !Number.isFinite(cursor.getTime())) {
      throw new Error("La date du dernier versement du bonus d’équipe est invalide.");
    }
    return cursor;
  }

  private async loadWeeklyTeamBonusSnapshot(
    tx: any,
    periodStart: Date,
    periodEnd: Date,
    percent: number,
    day: WeeklyTeamBonusDay,
  ): Promise<WeeklyTeamBonusSnapshot> {
    const buyer = alias(users, "weekly_bonus_buyer");
    const sponsor = alias(users, "weekly_bonus_sponsor");
    const hasPurchaseTransaction = sql`EXISTS (
      SELECT 1
      FROM transactions AS purchase_transaction
      WHERE purchase_transaction.user_id = ${userProducts.userId}
        AND purchase_transaction.type = 'purchase'
        AND purchase_transaction.amount::numeric = (${userProducts.purchasePrice} * -1)
        AND purchase_transaction.created_at >= ${userProducts.purchaseDate} - INTERVAL '10 seconds'
        AND purchase_transaction.created_at <= ${userProducts.purchaseDate} + INTERVAL '10 seconds'
    )`;
    const purchases = await tx.select({
      sponsorId: sponsor.id,
      sponsorName: sponsor.fullName,
      purchasePrice: userProducts.purchasePrice,
    })
      .from(userProducts)
      .innerJoin(buyer, eq(userProducts.userId, buyer.id))
      .innerJoin(sponsor, eq(sponsor.referralCode, buyer.referredBy))
      .where(and(
        eq(userProducts.assignedByAdmin, false),
        gte(userProducts.purchaseDate, periodStart),
        lt(userProducts.purchaseDate, periodEnd),
        sql`${userProducts.purchasePrice} IS NOT NULL AND ${userProducts.purchasePrice} > 0`,
        hasPurchaseTransaction,
      ));

    return createWeeklyTeamBonusSnapshot({
      periodStart,
      periodEnd,
      day,
      percent,
      purchases: purchases.map((purchase: { sponsorId: number; sponsorName: string; purchasePrice: number | null }) => ({
        sponsorId: purchase.sponsorId,
        sponsorName: purchase.sponsorName,
        purchasePrice: Number(purchase.purchasePrice),
      })),
    });
  }

  async previewWeeklyTeamBonus(percent: number, day: WeeklyTeamBonusDay): Promise<WeeklyTeamBonusSnapshot> {
    if (!Number.isFinite(percent) || percent < 0.01 || percent > 100 || !isWeeklyTeamBonusDay(day)) {
      throw new Error("Les paramètres du bonus hebdomadaire sont invalides.");
    }
    return db.transaction(async (tx) => {
      const now = new Date();
      const cursor = await this.getWeeklyTeamBonusCursor(tx);
      const periodStart = cursor ?? new Date(now.getTime() - WEEKLY_TEAM_BONUS_INITIAL_PERIOD_MS);
      if (periodStart.getTime() >= now.getTime()) {
        throw new Error("Aucun achat ne peut être inclus avant le prochain versement.");
      }
      return this.loadWeeklyTeamBonusSnapshot(tx, periodStart, now, percent, day);
    });
  }

  async confirmWeeklyTeamBonus(
    input: Pick<WeeklyTeamBonusSnapshot, "periodStart" | "periodEnd" | "day" | "percent" | "snapshotHash">,
    adminId: number,
  ): Promise<WeeklyTeamBonusSnapshot> {
    const periodStart = new Date(input.periodStart);
    const periodEnd = new Date(input.periodEnd);
    if (
      !Number.isFinite(periodStart.getTime()) ||
      !Number.isFinite(periodEnd.getTime()) ||
      periodStart.getTime() >= periodEnd.getTime() ||
      periodEnd.getTime() > Date.now() ||
      !Number.isFinite(input.percent) ||
      input.percent < 0.01 ||
      input.percent > 100 ||
      !isWeeklyTeamBonusDay(input.day) ||
      !/^[a-f0-9]{64}$/i.test(input.snapshotHash)
    ) {
      throw new Error("La confirmation du bonus hebdomadaire est invalide.");
    }

    return db.transaction(async (tx) => {
      const now = new Date();
      if (getWeeklyTeamBonusWeekday(now) !== input.day) {
        throw new WeeklyTeamBonusWrongDayError(
          `Le versement peut être confirmé uniquement le ${input.day} (heure du Tchad).`,
        );
      }
      const existingCursor = await this.getWeeklyTeamBonusCursor(tx);
      if (
        !existingCursor &&
        periodEnd.getTime() - periodStart.getTime() !== WEEKLY_TEAM_BONUS_INITIAL_PERIOD_MS
      ) {
        throw new WeeklyTeamBonusConflictError("Le premier versement doit porter sur les 7 jours précédant l’aperçu.");
      }
      await tx.insert(platformSettings)
        .values({
          key: WEEKLY_TEAM_BONUS_CURSOR_SETTING,
          value: periodStart.toISOString(),
          modifiedBy: adminId,
          modifiedAt: now,
        })
        .onConflictDoNothing({ target: platformSettings.key });
      const cursor = await this.getWeeklyTeamBonusCursor(tx, true);
      if (!cursor || cursor.getTime() !== periodStart.getTime()) {
        throw new WeeklyTeamBonusConflictError("Cette période a déjà été traitée. Actualisez l’aperçu.");
      }

      const snapshot = await this.loadWeeklyTeamBonusSnapshot(
        tx,
        periodStart,
        periodEnd,
        input.percent,
        input.day,
      );
      if (snapshot.snapshotHash !== input.snapshotHash) {
        throw new WeeklyTeamBonusConflictError("Les achats ou paramètres ont changé. Actualisez l’aperçu avant de confirmer.");
      }

      for (const recipient of snapshot.recipients) {
        if (!await this.adjustBalance(recipient.userId, "deposit", recipient.bonusAmount, tx)) {
          throw new Error(`Impossible de créditer le compte du parrain ${recipient.userId}.`);
        }
        await tx.insert(transactions).values({
          userId: recipient.userId,
          type: "weekly_team_bonus",
          amount: recipient.bonusAmount.toFixed(2),
          description: `Bonus hebdomadaire d’équipe (${input.percent} %) — achats des filleuls directs, du ${periodStart.toLocaleDateString("fr-FR", { timeZone: "Africa/Ndjamena" })} au ${periodEnd.toLocaleDateString("fr-FR", { timeZone: "Africa/Ndjamena" })}`,
        });
      }

      await tx.update(platformSettings)
        .set({ value: periodEnd.toISOString(), modifiedBy: adminId, modifiedAt: now })
        .where(eq(platformSettings.key, WEEKLY_TEAM_BONUS_CURSOR_SETTING));
      await tx.insert(adminAuditLog).values({
        adminId,
        action: "weekly_team_bonus_credit",
        targetUserId: null,
        details: `Bonus d’équipe ${input.percent} % : ${snapshot.recipientCount} parrain(s), ${snapshot.totalBonus.toFixed(2)} FCFA, période du ${periodStart.toISOString()} au ${periodEnd.toISOString()}.`,
      });

      return snapshot;
    });
  }

  // Admin
  async getStats(startDate?: Date, endDate?: Date): Promise<any> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Récupérer la date de réinitialisation des stats
    const statsResetDateStr = await this.getSetting("statsResetDate");
    const statsResetDate = statsResetDateStr ? new Date(statsResetDateStr) : new Date(0);
    
    const filterStart = startDate || new Date(0);
    const filterEnd = endDate || new Date();
    filterEnd.setHours(23, 59, 59, 999);

    const [totalUsersResult] = await db.select({ count: sql<number>`count(*)` }).from(users).where(gte(users.createdAt, statsResetDate));
    const [todayUsersResult] = await db.select({ count: sql<number>`count(*)` }).from(users).where(gte(users.createdAt, today));
    const [periodUsersResult] = await db.select({ count: sql<number>`count(*)` }).from(users)
      .where(and(gte(users.createdAt, filterStart), lte(users.createdAt, filterEnd)));
    
    const [totalDepositsResult] = await db.select({ total: sql<string>`COALESCE(SUM(${deposits.amount}), 0)` })
      .from(deposits).where(and(eq(deposits.status, "approved"), gte(deposits.createdAt, statsResetDate)));
    const [todayDepositsResult] = await db.select({ total: sql<string>`COALESCE(SUM(${deposits.amount}), 0)` })
      .from(deposits).where(and(eq(deposits.status, "approved"), gte(deposits.createdAt, today)));
    const [periodDepositsResult] = await db.select({ total: sql<string>`COALESCE(SUM(${deposits.amount}), 0)` })
      .from(deposits).where(and(eq(deposits.status, "approved"), gte(deposits.createdAt, filterStart), lte(deposits.createdAt, filterEnd)));
    const [pendingDepositsResult] = await db.select({ total: sql<string>`COALESCE(SUM(${deposits.amount}), 0)`, count: sql<number>`count(*)` })
      .from(deposits).where(eq(deposits.status, "pending"));
    
    const [totalWithdrawalsResult] = await db.select({ total: sql<string>`COALESCE(SUM(${withdrawals.amount}), 0)` })
      .from(withdrawals).where(and(eq(withdrawals.status, "approved"), gte(withdrawals.createdAt, statsResetDate)));
    const [todayWithdrawalsResult] = await db.select({ total: sql<string>`COALESCE(SUM(${withdrawals.amount}), 0)` })
      .from(withdrawals).where(and(eq(withdrawals.status, "approved"), gte(withdrawals.createdAt, today)));
    const [periodWithdrawalsResult] = await db.select({ total: sql<string>`COALESCE(SUM(${withdrawals.amount}), 0)` })
      .from(withdrawals).where(and(eq(withdrawals.status, "approved"), gte(withdrawals.createdAt, filterStart), lte(withdrawals.createdAt, filterEnd)));
    const [pendingWithdrawalsResult] = await db.select({ total: sql<string>`COALESCE(SUM(${withdrawals.amount}), 0)`, count: sql<number>`count(*)` })
      .from(withdrawals).where(eq(withdrawals.status, "pending"));
    
    const [usersWithProductsResult] = await db.select({ count: sql<number>`count(DISTINCT ${userProducts.userId})` })
      .from(userProducts).where(and(eq(userProducts.isActive, true), gte(userProducts.purchaseDate, statsResetDate)));
    
    // Récupérer les valeurs baseline pour les compteurs cumulatifs
    const baselineBalance = parseFloat(await this.getSetting("baselineTotalBalance") || "0");
    const baselineEarnings = parseFloat(await this.getSetting("baselineTotalEarnings") || "0");
    const baselineCommissions = parseFloat(await this.getSetting("baselineTotalCommissions") || "0");
    
    const totalBalance = await getPlatformBalanceForStats();
    
    const [totalEarningsResult] = await db.select({ total: sql<string>`COALESCE(SUM(CAST(${users.totalEarnings} AS DECIMAL)), 0)` })
      .from(users);
    
    const [totalProductsResult] = await db.select({ count: sql<number>`count(*)` })
      .from(userProducts).where(and(eq(userProducts.isActive, true), gte(userProducts.purchaseDate, statsResetDate)));
    
    const [totalCommissionsResult] = await db.select({ total: sql<string>`COALESCE(SUM(CAST(amount AS DECIMAL)), 0)` })
      .from(transactions).where(eq(transactions.type, "commission"));

    // Soustraire les valeurs baseline pour obtenir les stats depuis la réinitialisation
    const adjustedBalance = Math.max(0, totalBalance - baselineBalance);
    const adjustedEarnings = Math.max(0, parseFloat(totalEarningsResult?.total || "0") - baselineEarnings);
    const adjustedCommissions = Math.max(0, parseFloat(totalCommissionsResult?.total || "0") - baselineCommissions);

    return {
      totalUsers: totalUsersResult?.count || 0,
      todayUsers: todayUsersResult?.count || 0,
      periodUsers: periodUsersResult?.count || 0,
      totalDeposits: parseFloat(totalDepositsResult?.total || "0"),
      todayDeposits: parseFloat(todayDepositsResult?.total || "0"),
      periodDeposits: parseFloat(periodDepositsResult?.total || "0"),
      pendingDeposits: parseFloat(pendingDepositsResult?.total || "0"),
      pendingDepositsCount: pendingDepositsResult?.count || 0,
      totalWithdrawals: parseFloat(totalWithdrawalsResult?.total || "0"),
      todayWithdrawals: parseFloat(todayWithdrawalsResult?.total || "0"),
      periodWithdrawals: parseFloat(periodWithdrawalsResult?.total || "0"),
      pendingWithdrawals: parseFloat(pendingWithdrawalsResult?.total || "0"),
      pendingWithdrawalsCount: pendingWithdrawalsResult?.count || 0,
      usersWithProducts: usersWithProductsResult?.count || 0,
      totalBalance: adjustedBalance,
      totalEarnings: adjustedEarnings,
      totalActiveProducts: totalProductsResult?.count || 0,
      totalCommissions: adjustedCommissions,
    };
  }

  async logAdminAction(adminId: number, action: string, targetUserId: number | null, details: string): Promise<void> {
    await db.insert(adminAuditLog).values({ adminId, action, targetUserId, details });
  }

  async getNonSuperAdminAuditLogs(
    limit: number,
    offset: number,
    search: string,
  ): Promise<AdminAuditLogPage> {
    const actor = alias(users, "audit_actor");
    const target = alias(users, "audit_target");
    const conditions = [eq(actor.isSuperAdmin, false)];
    const query = search.trim();
    if (query) {
      const pattern = `%${query}%`;
      const searchCondition = or(
        ilike(actor.fullName, pattern),
        ilike(actor.phone, pattern),
        ilike(target.fullName, pattern),
        ilike(target.phone, pattern),
        ilike(adminAuditLog.action, pattern),
        ilike(adminAuditLog.details, pattern),
      );
      if (searchCondition) conditions.push(searchCondition);
    }

    const rows = await db.select({
      id: adminAuditLog.id,
      adminId: adminAuditLog.adminId,
      actorName: actor.fullName,
      actorPhone: actor.phone,
      actorCountry: actor.country,
      actorIsAdmin: actor.isAdmin,
      actorIsBanker: actor.isBanker,
      action: adminAuditLog.action,
      targetUserId: adminAuditLog.targetUserId,
      targetName: target.fullName,
      targetPhone: target.phone,
      targetCountry: target.country,
      details: adminAuditLog.details,
      createdAt: adminAuditLog.createdAt,
    })
      .from(adminAuditLog)
      .innerJoin(actor, eq(actor.id, adminAuditLog.adminId))
      .leftJoin(target, eq(target.id, adminAuditLog.targetUserId))
      .where(and(...conditions))
      .orderBy(desc(adminAuditLog.createdAt), desc(adminAuditLog.id))
      .limit(limit + 1)
      .offset(offset);

    return {
      items: rows.slice(0, limit),
      hasMore: rows.length > limit,
    };
  }

  async resetStats(): Promise<void> {
    // Stocke la date de réinitialisation - les stats ne comptent que les données après cette date
    await this.setSetting("statsResetDate", new Date().toISOString());
    
    // Stocker les valeurs baseline pour les compteurs cumulatifs (solde et gains)
    const currentBalance = await getPlatformBalanceForStats();
    const [currentEarnings] = await db.select({ total: sql<string>`COALESCE(SUM(CAST(${users.totalEarnings} AS DECIMAL)), 0)` }).from(users);
    const [currentCommissions] = await db.select({ total: sql<string>`COALESCE(SUM(CAST(amount AS DECIMAL)), 0)` }).from(transactions).where(eq(transactions.type, "commission"));
    
    await this.setSetting("baselineTotalBalance", currentBalance.toFixed(2));
    await this.setSetting("baselineTotalEarnings", currentEarnings?.total || "0");
    await this.setSetting("baselineTotalCommissions", currentCommissions?.total || "0");
  }

  // Gift Codes
  async getAllGiftCodes(): Promise<GiftCode[]> {
    return await db.select().from(giftCodes).orderBy(desc(giftCodes.createdAt));
  }

  async getGiftCodeByCode(code: string): Promise<GiftCode | undefined> {
    const [giftCode] = await db.select().from(giftCodes).where(
      sql`UPPER(${giftCodes.code}) = UPPER(${code})`
    );
    return giftCode || undefined;
  }

  async createGiftCode(data: { code: string; amount: string; maxUses: number; expiresAt: Date; createdBy: number }): Promise<GiftCode> {
    const [giftCode] = await db.insert(giftCodes).values(data).returning();
    return giftCode;
  }

  async deleteGiftCode(id: number): Promise<void> {
    await db.delete(giftCodes).where(eq(giftCodes.id, id));
  }

  async hasUserClaimedGiftCode(userId: number, giftCodeId: number): Promise<boolean> {
    const [claim] = await db.select().from(giftCodeClaims).where(
      and(eq(giftCodeClaims.userId, userId), eq(giftCodeClaims.giftCodeId, giftCodeId))
    );
    return !!claim;
  }

  async claimGiftCode(userId: number, giftCodeId: number, amount: number): Promise<void> {
    await db.transaction(async (tx) => {
      await tx.insert(giftCodeClaims).values({ userId, giftCodeId });
      await tx.update(giftCodes).set({
        currentUses: sql`${giftCodes.currentUses} + 1`
      }).where(eq(giftCodes.id, giftCodeId));
      await this.adjustBalance(userId, "deposit", amount, tx);
      await tx.insert(transactions).values({
        userId,
        type: "gift_code",
        amount: amount.toString(),
        description: `Bonus code cadeau`
      });
    });
  }

  // Countries
  async getCountries(): Promise<Country[]> {
    return await db.select().from(countries);
  }

  async getActiveCountries(): Promise<Country[]> {
    return await db.select().from(countries).where(eq(countries.isActive, true));
  }

  async getCountry(id: number): Promise<Country | undefined> {
    const [country] = await db.select().from(countries).where(eq(countries.id, id));
    return country || undefined;
  }

  async createCountry(data: Partial<Country>): Promise<Country> {
    const [country] = await db.insert(countries).values(data as any).returning();
    return country;
  }

  async updateCountry(id: number, data: Partial<Country>): Promise<Country> {
    const [country] = await db.update(countries).set(data as any).where(eq(countries.id, id)).returning();
    return country;
  }

  async deleteCountry(id: number): Promise<void> {
    await db.delete(countries).where(eq(countries.id, id));
  }

  // Payment Numbers
  async getPaymentNumbers(): Promise<PaymentNumber[]> {
    return await db.select().from(paymentNumbers).orderBy(desc(paymentNumbers.createdAt));
  }

  async getAdminPaymentNumberStatistics() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [depositRows, bankerRows] = await Promise.all([
      db.select({
        paymentNumberId: deposits.paymentNumberId,
        totalAmount: sql<string>`COALESCE(SUM(${deposits.amount}), 0)`,
        todayAmount: sql<string>`COALESCE(SUM(CASE WHEN ${deposits.processedAt} >= ${today} AND ${deposits.processedAt} < ${tomorrow} THEN ${deposits.amount} ELSE 0 END), 0)`,
      })
        .from(deposits)
        .where(eq(deposits.status, "approved"))
        .groupBy(deposits.paymentNumberId),
      db.select({
        bankerId: users.id,
        fullName: users.fullName,
        phone: users.phone,
        country: users.country,
        totalWithdrawals: sql<string>`COALESCE(SUM(${withdrawals.amount}), 0)`,
        todayWithdrawals: sql<string>`COALESCE(SUM(CASE WHEN ${withdrawals.processedAt} >= ${today} AND ${withdrawals.processedAt} < ${tomorrow} THEN ${withdrawals.amount} ELSE 0 END), 0)`,
      })
        .from(users)
        .leftJoin(withdrawals, and(
          eq(withdrawals.processedBy, users.id),
          eq(withdrawals.status, "approved"),
        ))
        .where(eq(users.isBanker, true))
        .groupBy(users.id, users.fullName, users.phone, users.country)
        .orderBy(asc(users.country), asc(users.fullName)),
    ]);

    return {
      paymentNumbers: depositRows
        .filter((row): row is typeof row & { paymentNumberId: number } => row.paymentNumberId !== null)
        .map(row => ({
          paymentNumberId: row.paymentNumberId,
          totalAmount: Number(row.totalAmount),
          todayAmount: Number(row.todayAmount),
        })),
      bankers: bankerRows.map(row => ({
        bankerId: row.bankerId,
        fullName: row.fullName,
        phone: row.phone,
        country: row.country,
        totalWithdrawals: Number(row.totalWithdrawals),
        todayWithdrawals: Number(row.todayWithdrawals),
      })),
    };
  }

  async getPaymentNumber(id: number): Promise<PaymentNumber | undefined> {
    const [num] = await db.select().from(paymentNumbers).where(eq(paymentNumbers.id, id));
    return num || undefined;
  }

  async getPaymentNumbersByCountry(country: string): Promise<PaymentNumber[]> {
    return await db.select().from(paymentNumbers)
      .where(and(eq(paymentNumbers.country, country), eq(paymentNumbers.isActive, true)))
      .orderBy(paymentNumbers.operatorName);
  }

  async createPaymentNumber(data: Partial<PaymentNumber>): Promise<PaymentNumber> {
    const [num] = await db.insert(paymentNumbers).values(data as any).returning();
    return num;
  }

  async updatePaymentNumber(id: number, data: Partial<PaymentNumber>): Promise<PaymentNumber> {
    const [num] = await db.update(paymentNumbers).set(data as any).where(eq(paymentNumbers.id, id)).returning();
    return num;
  }

  async deletePaymentNumber(id: number): Promise<void> {
    await db.delete(paymentNumbers).where(eq(paymentNumbers.id, id));
  }

  // Staking Products
  async getStakingProducts(): Promise<StakingProduct[]> {
    return await db.select().from(stakingProducts).orderBy(stakingProducts.createdAt);
  }

  async getActiveStakingProducts(): Promise<StakingProduct[]> {
    return await db.select().from(stakingProducts)
      .where(eq(stakingProducts.isActive, true))
      .orderBy(stakingProducts.launchDate);
  }

  async getStakingProduct(id: number): Promise<StakingProduct | undefined> {
    const [sp] = await db.select().from(stakingProducts).where(eq(stakingProducts.id, id));
    return sp || undefined;
  }

  async createStakingProduct(data: Partial<StakingProduct>): Promise<StakingProduct> {
    const [sp] = await db.insert(stakingProducts).values(data as any).returning();
    return sp;
  }

  async updateStakingProduct(id: number, data: Partial<StakingProduct>): Promise<StakingProduct> {
    const [sp] = await db.update(stakingProducts).set(data as any).where(eq(stakingProducts.id, id)).returning();
    return sp;
  }

  async deleteStakingProduct(id: number): Promise<void> {
    await db.delete(stakingProducts).where(eq(stakingProducts.id, id));
  }

  async purchaseStaking(userId: number, stakingProductId: number): Promise<UserStaking> {
    const sp = await this.getStakingProduct(stakingProductId);
    if (!sp) throw new Error("Produit de staking introuvable");
    if (!sp.isActive) throw new Error("Produit de staking inactif");

    const now = new Date();
    if (sp.launchDate && new Date(sp.launchDate) > now) {
      throw new Error("Ce produit n'est pas encore disponible à l'achat");
    }

    const releaseDate = new Date(now.getTime() + sp.lockDays * 24 * 60 * 60 * 1000);
    return db.transaction(async (tx) => {
      const [user] = await tx.select().from(users).where(eq(users.id, userId)).for("update");
      if (!user) throw new Error("Utilisateur introuvable");
      const currentBalance = parseFloat(user.balance);
      if (currentBalance < sp.price) {
        throw new Error(`Votre solde est insuffisant. Il vous manque ${(sp.price - currentBalance).toLocaleString()} ${user.country === "TD" ? "XAF" : "XOF"}.`);
      }

      const activeProds = await tx.select().from(userProducts)
        .where(and(eq(userProducts.userId, userId), eq(userProducts.isActive, true)));
      if (activeProds.length === 0) {
        throw new Error("Vous devez posséder un produit actif avant d'accéder au Staking");
      }

      if (!await this.adjustBalance(userId, "deposit", -sp.price, tx)) {
        throw new Error("Votre solde est insuffisant pour cet achat.");
      }

      const [staking] = await tx.insert(userStakings).values({
        userId,
        stakingProductId,
        amountPaid: sp.price,
        returnAmount: sp.returnAmount,
        purchasedAt: now,
        releaseDate,
        status: "active",
      }).returning();

      await tx.insert(transactions).values({
        userId,
        type: "staking",
        amount: (-sp.price).toString(),
        description: `Staking: ${sp.name}`,
      });
      return staking;
    });
  }

  async getUserStakings(userId: number): Promise<(UserStaking & { product: StakingProduct })[]> {
    const result = await db.select({ staking: userStakings, product: stakingProducts })
      .from(userStakings)
      .innerJoin(stakingProducts, eq(userStakings.stakingProductId, stakingProducts.id))
      .where(eq(userStakings.userId, userId))
      .orderBy(desc(userStakings.purchasedAt));
    return result.map(r => ({ ...r.staking, product: r.product }));
  }

  async getAllUserStakings(): Promise<(UserStaking & { product: StakingProduct; user: User })[]> {
    const result = await db.select({ staking: userStakings, product: stakingProducts, user: users })
      .from(userStakings)
      .innerJoin(stakingProducts, eq(userStakings.stakingProductId, stakingProducts.id))
      .innerJoin(users, eq(userStakings.userId, users.id))
      .orderBy(desc(userStakings.purchasedAt));
    return result.map(r => ({ ...r.staking, product: r.product, user: r.user }));
  }

  async releaseMaturedStakings(): Promise<void> {
    const now = new Date();
    const matured = await db.select().from(userStakings)
      .where(and(eq(userStakings.status, "active"), lte(userStakings.releaseDate, now)));

    for (const staking of matured) {
      try {
        await db.transaction(async (tx) => {
          const [released] = await tx.update(userStakings)
          .set({ status: "released", releasedAt: now })
          .where(and(
            eq(userStakings.id, staking.id),
            eq(userStakings.status, "active"),
            lte(userStakings.releaseDate, now),
          ))
          .returning({ id: userStakings.id });
          if (!released) return;

          if (!await this.adjustBalance(staking.userId, "withdrawal", staking.returnAmount, tx)) {
            throw new Error("Utilisateur introuvable lors du versement du staking");
          }

          await tx.insert(transactions).values({
            userId: staking.userId,
            type: "staking_release",
            amount: staking.returnAmount.toString(),
            description: `Déblocage staking #${staking.id}`,
          });
        });
      } catch (e) {
        console.error("Error releasing staking:", staking.id, e);
      }
    }
  }
}

export const storage = new DatabaseStorage();
