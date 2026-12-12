import assert from "node:assert/strict";
import test from "node:test";
import { requestWithdrawal as requestWithdrawalAt } from "./withdrawal-request.ts";

const DURING_PHILIPPINES_WITHDRAWAL_HOURS = new Date("2026-11-11T05:00:00Z");

function requestWithdrawal(
  userId: number,
  rawAmount: unknown,
  storage: ReturnType<typeof createWithdrawalFixtures>["storage"],
  rawWalletId?: unknown,
  options: { expectedWalletId?: number; claudePayOrderId?: string } = {},
) {
  return requestWithdrawalAt(
    userId,
    rawAmount,
    storage,
    rawWalletId,
    DURING_PHILIPPINES_WITHDRAWAL_HOURS,
    options,
  );
}

function createWithdrawalFixtures(overrides: {
  user?: Record<string, unknown>;
  settings?: Record<string, string>;
  todayCount?: number;
  hasActiveStableProduct?: boolean;
} = {}) {
  const updates: Array<{ userId: number; data: Record<string, unknown> }> = [];
  const createdWithdrawals: Array<Record<string, unknown>> = [];
  const user = {
    id: 42,
    fullName: "Utilisateur test",
    country: "PH",
    balance: "60000.00",
    depositBalance: "50000.00",
    withdrawalBalance: "10000.00",
    hasActiveProduct: true,
    isWithdrawalBlocked: false,
    mustInviteToWithdraw: false,
    ...overrides.user,
  };
  const wallet = {
    id: 8,
    userId: 42,
    accountName: "Compte test",
    accountNumber: "000000000",
    paymentMethod: "Mobile Money",
    country: String(user.country),
    isDefault: true,
  };
  const alternateWallet = {
    id: 9,
    userId: 42,
    accountName: "Autre compte",
    accountNumber: "0102030405",
    paymentMethod: "Moov Money",
    country: String(user.country),
    isDefault: false,
  };
  let nextWithdrawalId = 1;

  const storage = {
    async getUser(userId: number) {
      return userId === user.id ? user : undefined;
    },
    async hasActiveStableProduct() {
      return overrides.hasActiveStableProduct ?? true;
    },
    async getSettings() {
      return {
        minWithdrawal: "1000",
        maxWithdrawalsPerDay: "2",
        withdrawalFees: "20",
        withdrawalStartHour: "9",
        withdrawalEndHour: "17",
        withdrawalTimezone: "Asia/Manila",
        disableSundayWithdrawals: "false",
        ...overrides.settings,
      };
    },
    async getTeamStats() {
      return { level1Invested: 1 };
    },
    async getDefaultWallet() {
      return wallet;
    },
    async getWallets(userId: number) {
      return userId === user.id ? [wallet, alternateWallet] : [];
    },
    async getUserWithdrawalCountToday() {
      return overrides.todayCount ?? 0;
    },
    async reserveWithdrawal(userId: number, amount: number, data: Record<string, unknown>) {
      if (Number(user.balance) < amount) return undefined;
      const fromWithdrawal = Math.min(Number(user.withdrawalBalance), amount);
      const fromDeposit = amount - fromWithdrawal;
      user.withdrawalBalance = (Number(user.withdrawalBalance) - fromWithdrawal).toFixed(2);
      user.depositBalance = (Number(user.depositBalance) - fromDeposit).toFixed(2);
      user.balance = (Number(user.balance) - amount).toFixed(2);
      updates.push({
        userId,
        data: {
          balance: user.balance,
          depositBalance: user.depositBalance,
          withdrawalBalance: user.withdrawalBalance,
        },
      });
      const withdrawal = { id: nextWithdrawalId++, userId, amount, ...data };
      createdWithdrawals.push(withdrawal);
      return withdrawal;
    },
  };

  return { storage, updates, createdWithdrawals, user, wallet, alternateWallet };
}

test("withdrawal requests are rejected outside the configured Philippines time window", async () => {
  const fixtures = createWithdrawalFixtures();

  await assert.rejects(
    requestWithdrawalAt(42, 5000, fixtures.storage, undefined, new Date("2026-11-11T00:59:00Z")),
    { message: "Withdrawals are available from 9:00 to 17:00 Philippines time." },
  );
  assert.deepEqual(fixtures.updates, []);
  assert.deepEqual(fixtures.createdWithdrawals, []);
});

test("withdrawal requests use Philippines time when the saved timezone is missing", async () => {
  const fixtures = createWithdrawalFixtures({
    settings: { withdrawalTimezone: "" },
  });

  const result = await requestWithdrawalAt(
    42,
    5000,
    fixtures.storage,
    undefined,
    new Date("2026-11-11T02:00:00Z"),
  );

  assert.equal(result.withdrawal.status, "pending");
});

test("Sunday withdrawals are blocked only when the administrator enables the setting", async () => {
  const enabled = createWithdrawalFixtures({
    settings: { disableSundayWithdrawals: "true" },
  });
  await assert.rejects(
    requestWithdrawalAt(42, 5000, enabled.storage, undefined, new Date("2026-11-15T08:00:00Z")),
    { message: "Banks do not process withdrawals on Sundays. Please try again on Monday." },
  );
  assert.deepEqual(enabled.updates, []);
  assert.deepEqual(enabled.createdWithdrawals, []);

  const disabled = createWithdrawalFixtures();
  const result = await requestWithdrawalAt(
    42,
    5000,
    disabled.storage,
    undefined,
    new Date("2026-11-15T08:00:00Z"),
  );
  assert.equal(result.withdrawal.status, "pending");
});

test("global withdrawal suspension returns the administrator's reason before reserving funds", async () => {
  const fixtures = createWithdrawalFixtures({
    settings: {
      disableAllWithdrawals: "true",
      withdrawalBlockReason: "Les retraits sont suspendus pour l’anniversaire de la plateforme.",
    },
  });

  await assert.rejects(
    requestWithdrawal(42, 5000, fixtures.storage),
    {
      statusCode: 423,
      message: "Les retraits sont suspendus pour l’anniversaire de la plateforme.",
    },
  );
  assert.deepEqual(fixtures.updates, []);
  assert.deepEqual(fixtures.createdWithdrawals, []);
});

test("global withdrawal suspension fails closed if its reason is missing", async () => {
  const fixtures = createWithdrawalFixtures({
    settings: { disableAllWithdrawals: "true", withdrawalBlockReason: "" },
  });

  await assert.rejects(
    requestWithdrawal(42, 5000, fixtures.storage),
    {
      statusCode: 503,
      message: "Withdrawals are temporarily suspended. Please try again later.",
    },
  );
  assert.deepEqual(fixtures.updates, []);
  assert.deepEqual(fixtures.createdWithdrawals, []);
});

test("withdrawal requires an active daily-earnings product, not just a historical product flag", async () => {
  const fixtures = createWithdrawalFixtures({
    user: { hasActiveProduct: true },
    hasActiveStableProduct: false,
  });

  await assert.rejects(
    requestWithdrawal(42, 5000, fixtures.storage),
    { message: "You need an active daily-earning product to withdraw." },
  );

  assert.deepEqual(fixtures.updates, []);
  assert.deepEqual(fixtures.createdWithdrawals, []);
});

test("non-Benin withdrawal keeps using the default wallet even if another wallet ID is sent", async () => {
  const fixtures = createWithdrawalFixtures();

  const result = await requestWithdrawal(42, 5000, fixtures.storage, fixtures.alternateWallet.id);

  assert.equal(result.amount, 5000);
  assert.equal(result.netAmount, 4000);
  assert.equal(result.withdrawal.status, "pending");
  assert.deepEqual(fixtures.updates, [
    {
      userId: 42,
      data: {
        balance: "55000.00",
        depositBalance: "50000.00",
        withdrawalBalance: "5000.00",
      },
    },
  ]);
  assert.deepEqual(fixtures.createdWithdrawals, [
    {
      id: 1,
      userId: 42,
      amount: 5000,
      netAmount: 4000,
      fees: 1000,
      accountName: fixtures.wallet.accountName,
      accountNumber: fixtures.wallet.accountNumber,
      country: fixtures.wallet.country,
      paymentMethod: fixtures.wallet.paymentMethod,
      status: "pending",
    },
  ]);
  assert.equal(
    "depositId" in fixtures.createdWithdrawals[0],
    false,
    "withdrawal should not link to a deposit",
  );
  assert.equal(
    "prepaymentId" in fixtures.createdWithdrawals[0],
    false,
    "withdrawal should not link to a prepayment",
  );
  assert.equal(fixtures.user.depositBalance, "50000.00");
  assert.equal(fixtures.user.withdrawalBalance, "5000.00");
});

test("a unified balance can use funds previously classified as deposits", async () => {
  const fixtures = createWithdrawalFixtures({
    user: { withdrawalBalance: "1000.00", balance: "51000.00" },
  });

  const result = await requestWithdrawal(42, 5000, fixtures.storage);

  assert.equal(result.amount, 5000);
  assert.equal(fixtures.user.balance, "46000.00");
  assert.equal(fixtures.user.withdrawalBalance, "0.00");
  assert.equal(fixtures.user.depositBalance, "46000.00");
  assert.equal(fixtures.createdWithdrawals.length, 1);
});

test("Benin withdrawal uses the wallet selected by the user", async () => {
  const fixtures = createWithdrawalFixtures({ user: { country: "BJ" } });

  const result = await requestWithdrawal(42, 5000, fixtures.storage, fixtures.alternateWallet.id);

  assert.equal(result.wallet.id, fixtures.alternateWallet.id);
  assert.equal(result.withdrawal.accountName, fixtures.alternateWallet.accountName);
  assert.equal(result.withdrawal.accountNumber, fixtures.alternateWallet.accountNumber);
  assert.equal(result.withdrawal.country, "BJ");
  assert.equal(result.withdrawal.paymentMethod, fixtures.alternateWallet.paymentMethod);
});

test("Benin withdrawal without a selected wallet is rejected before balance changes", async () => {
  const fixtures = createWithdrawalFixtures({ user: { country: "BJ" } });

  await assert.rejects(
    requestWithdrawal(42, 5000, fixtures.storage),
    { message: "Select a withdrawal wallet." },
  );

  assert.deepEqual(fixtures.updates, []);
  assert.deepEqual(fixtures.createdWithdrawals, []);
});

test("Benin withdrawal rejects a wallet that does not belong to the user", async () => {
  const fixtures = createWithdrawalFixtures({ user: { country: "BJ" } });

  await assert.rejects(
    requestWithdrawal(42, 5000, fixtures.storage, 999),
    { message: "The selected withdrawal wallet is invalid." },
  );

  assert.deepEqual(fixtures.updates, []);
  assert.deepEqual(fixtures.createdWithdrawals, []);
});

test("invalid withdrawal amount is rejected without changing balance or creating a withdrawal", async () => {
  const fixtures = createWithdrawalFixtures();

  await assert.rejects(
    requestWithdrawal(42, 500, fixtures.storage),
    { message: "Minimum withdrawal: 1000 PHP" },
  );

  assert.deepEqual(fixtures.updates, []);
  assert.deepEqual(fixtures.createdWithdrawals, []);
});

test("Claude Pay payout reference and processing status are reserved with the withdrawal", async () => {
  const fixtures = createWithdrawalFixtures();
  const result = await requestWithdrawal(42, 5000, fixtures.storage, undefined, {
    expectedWalletId: 8,
    claudePayOrderId: "CP-PAYOUT-test-reference",
  });

  assert.equal(result.withdrawal.status, "processing");
  assert.equal(result.withdrawal.claudePayOrderId, "CP-PAYOUT-test-reference");
  assert.equal(fixtures.createdWithdrawals.length, 1);
  assert.equal(fixtures.user.balance, "55000.00");
});

test("Claude Pay payout does not reserve funds if the wallet changed during preflight", async () => {
  const fixtures = createWithdrawalFixtures();

  await assert.rejects(
    requestWithdrawal(42, 5000, fixtures.storage, undefined, {
      expectedWalletId: 9,
      claudePayOrderId: "CP-PAYOUT-test-reference",
    }),
    /wallet changed/i,
  );
  assert.equal(fixtures.user.balance, "60000.00");
  assert.equal(fixtures.createdWithdrawals.length, 0);
});