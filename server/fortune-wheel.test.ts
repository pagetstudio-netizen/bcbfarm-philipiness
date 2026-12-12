import assert from "node:assert/strict";
import test from "node:test";
import {
  FORTUNE_WHEEL_DRAW_PRIZES,
  FORTUNE_WHEEL_FRANC_PRIZES,
  FORTUNE_WHEEL_FRANC_TO_PHP_RATE,
  FORTUNE_WHEEL_LOSS_CHANCE_PERCENT,
  FORTUNE_WHEEL_PRIZES,
  getFortuneWheelLossRotationDegrees,
  getFortuneWheelRotationDegrees,
  selectFortuneWheelOutcome,
  selectFortuneWheelPrizeIndex,
} from "../shared/fortune-wheel";
import { getStablePurchaseSpinAwards } from "./fortune-wheel-policy";

test("fortune wheel converts nine game-only franc prizes to PHP starting at PHP 5", () => {
  assert.equal(FORTUNE_WHEEL_FRANC_TO_PHP_RATE, 10);
  assert.deepEqual(FORTUNE_WHEEL_FRANC_PRIZES, [
    0.5,
    1,
    2,
    5,
    10,
    20,
    50,
    100,
    500,
  ]);
  assert.deepEqual(FORTUNE_WHEEL_PRIZES, [
    5,
    10,
    20,
    50,
    100,
    200,
    500,
    1000,
    5000,
  ]);
  assert.ok(FORTUNE_WHEEL_PRIZES.every((amount) => amount >= 5));
});

test("wheel payouts never exceed PHP 50 and keep the higher labels display-only", () => {
  assert.deepEqual(FORTUNE_WHEEL_DRAW_PRIZES, [5, 10, 20, 50]);
  assert.deepEqual(FORTUNE_WHEEL_DRAW_PRIZES, FORTUNE_WHEEL_PRIZES.slice(0, 4));
  assert.ok(FORTUNE_WHEEL_DRAW_PRIZES.every((amount) => amount <= 50));
});

test("PHP 50 is a rare 5 percent wheel prize", () => {
  const counts = new Map<number, number>();
  for (let roll = 0; roll < 100; roll += 1) {
    const prizeIndex = selectFortuneWheelPrizeIndex(roll);
    const amount = FORTUNE_WHEEL_PRIZES[prizeIndex];
    counts.set(amount, (counts.get(amount) ?? 0) + 1);
  }

  assert.deepEqual([...counts.entries()], [
    [5, 45],
    [10, 30],
    [20, 20],
    [50, 5],
  ]);
});

test("wheel prize selection rejects values outside the random draw range", () => {
  assert.throws(() => selectFortuneWheelPrizeIndex(-1), RangeError);
  assert.throws(() => selectFortuneWheelPrizeIndex(100), RangeError);
});

test("one in five wheel turns loses without selecting a prize amount", () => {
  assert.equal(FORTUNE_WHEEL_LOSS_CHANCE_PERCENT, 20);
  const outcomes = Array.from({ length: 100 }, (_, lossRoll) =>
    selectFortuneWheelOutcome(lossRoll, 99, lossRoll % FORTUNE_WHEEL_PRIZES.length),
  );
  const losses = outcomes.filter((outcome) => !outcome.won);
  const wins = outcomes.filter((outcome) => outcome.won);

  assert.equal(losses.length, 20);
  assert.equal(wins.length, 80);
  assert.ok(losses.every((outcome) => !outcome.won && outcome.lossBoundaryIndex >= 0));
});

test("wheel loss animation stops on a divider between prize segments", () => {
  const segmentDegrees = 360 / FORTUNE_WHEEL_PRIZES.length;

  for (let boundaryIndex = 0; boundaryIndex < FORTUNE_WHEEL_PRIZES.length; boundaryIndex += 1) {
    const rotation = getFortuneWheelLossRotationDegrees(boundaryIndex);
    const normalized = rotation % 360;
    const expected = (360 - (boundaryIndex * segmentDegrees)) % 360;
    assert.equal(normalized, expected);
  }

  assert.throws(
    () => getFortuneWheelLossRotationDegrees(FORTUNE_WHEEL_PRIZES.length),
    RangeError,
  );
});

test("the selected wheel segment aligns with the fixed pointer after full rotations", () => {
  const segmentDegrees = 360 / FORTUNE_WHEEL_PRIZES.length;

  FORTUNE_WHEEL_PRIZES.forEach((_, prizeIndex) => {
    const rotation = getFortuneWheelRotationDegrees(prizeIndex);
    const normalized = rotation % 360;
    const expected = (360 - ((prizeIndex * segmentDegrees) + (segmentDegrees / 2))) % 360;
    assert.equal(normalized, expected);
  });
});

test("fortune wheel rotation rejects an invalid prize index", () => {
  assert.throws(() => getFortuneWheelRotationDegrees(-1), RangeError);
  assert.throws(
    () => getFortuneWheelRotationDegrees(FORTUNE_WHEEL_PRIZES.length),
    RangeError,
  );
});

test("every paid stable purchase earns the buyer one spin, and the sponsor only on a referred buyer's first", () => {
  assert.deepEqual(getStablePurchaseSpinAwards({
    productType: "stable",
    isPaidPurchase: true,
    assignedByAdmin: false,
    isFirstStableProductPurchase: true,
    isReferred: true,
  }), { buyerSpins: 1, sponsorSpins: 1 });

  assert.deepEqual(getStablePurchaseSpinAwards({
    productType: "stable",
    isPaidPurchase: true,
    assignedByAdmin: false,
    isFirstStableProductPurchase: false,
    isReferred: true,
  }), { buyerSpins: 1, sponsorSpins: 0 });

  assert.deepEqual(getStablePurchaseSpinAwards({
    productType: "stable",
    isPaidPurchase: true,
    assignedByAdmin: false,
    isFirstStableProductPurchase: true,
    isReferred: false,
  }), { buyerSpins: 1, sponsorSpins: 0 });
});

test("free, admin-assigned, and activity purchases do not award wheel spins", () => {
  const ineligiblePurchases = [
    { productType: "stable" as const, isPaidPurchase: false, assignedByAdmin: false, isFirstStableProductPurchase: true, isReferred: true },
    { productType: "stable" as const, isPaidPurchase: true, assignedByAdmin: true, isFirstStableProductPurchase: true, isReferred: true },
    { productType: "activity" as const, isPaidPurchase: true, assignedByAdmin: false, isFirstStableProductPurchase: false, isReferred: true },
  ];

  for (const purchase of ineligiblePurchases) {
    assert.deepEqual(getStablePurchaseSpinAwards(purchase), {
      buyerSpins: 0,
      sponsorSpins: 0,
    });
  }
});
