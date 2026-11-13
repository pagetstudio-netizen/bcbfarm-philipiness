import assert from "node:assert/strict";
import test from "node:test";
import { calculatePlatformBalanceTotal } from "./platform-balance-stat.ts";

test("excludes an unspent signup bonus for accounts without a deposit or product", () => {
  assert.equal(calculatePlatformBalanceTotal([
    { balance: "300.00", signupBonusTotal: "300.00", isEligibleForSignupBonusCount: false },
  ]), 0);
});

test("keeps other remaining balance after excluding the signup bonus", () => {
  assert.equal(calculatePlatformBalanceTotal([
    { balance: "450.00", signupBonusTotal: "300.00", isEligibleForSignupBonusCount: false },
  ]), 150);
});

test("counts the full balance once an account has a deposit or a non-revoked product", () => {
  assert.equal(calculatePlatformBalanceTotal([
    { balance: "450.25", signupBonusTotal: "300.00", isEligibleForSignupBonusCount: true },
  ]), 450.25);
});

test("never subtracts more signup bonus than the account's remaining balance", () => {
  assert.equal(calculatePlatformBalanceTotal([
    { balance: "75.50", signupBonusTotal: "300.00", isEligibleForSignupBonusCount: false },
  ]), 0);
});
