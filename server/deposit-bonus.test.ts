import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateDepositBonusAmount,
  getDepositWeekday,
  isDepositBonusEligible,
} from "./deposit-bonus";

test("calculates a percentage bonus to two decimal places", () => {
  assert.equal(calculateDepositBonusAmount(2000, 5), 100);
  assert.equal(calculateDepositBonusAmount(975, 3.25), 31.69);
});

test("uses the deposit account country's local weekday", () => {
  const instant = new Date("2026-03-08T23:30:00.000Z");
  assert.equal(getDepositWeekday(instant, "CM"), "monday");
  assert.equal(getDepositWeekday(instant, "CI"), "sunday");
  assert.equal(isDepositBonusEligible(instant, "CM", "monday"), true);
  assert.equal(isDepositBonusEligible(instant, "CI", "monday"), false);
});

test("rejects invalid dates, weekdays, and bonus percentages", () => {
  assert.equal(getDepositWeekday(new Date("invalid"), "TG"), null);
  assert.equal(isDepositBonusEligible(new Date(), "TG", "not-a-day"), false);
  assert.equal(calculateDepositBonusAmount(2000, 0), 0);
  assert.equal(calculateDepositBonusAmount(2000, 101), 0);
});
