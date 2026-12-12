import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateWeeklyTeamBonusAmount,
  createWeeklyTeamBonusSnapshot,
} from "./weekly-team-bonus";
import { getWeeklyTeamBonusWeekday } from "@shared/weekly-team-bonus";

test("calculates weekly bonus to two decimal places", () => {
  assert.equal(calculateWeeklyTeamBonusAmount(2000, 5), 100);
  assert.equal(calculateWeeklyTeamBonusAmount(975, 3.25), 31.69);
  assert.equal(calculateWeeklyTeamBonusAmount(1, 5), 0.05);
});

test("combines all paid product purchases by direct sponsor", () => {
  const snapshot = createWeeklyTeamBonusSnapshot({
    periodStart: new Date("2026-11-03T10:00:00.000Z"),
    periodEnd: new Date("2026-11-10T10:00:00.000Z"),
    day: "tuesday",
    percent: 5,
    purchases: [
      { sponsorId: 4, sponsorName: "Awa", purchasePrice: 2000 },
      { sponsorId: 4, sponsorName: "Awa", purchasePrice: 3000 },
      { sponsorId: 9, sponsorName: "Binta", purchasePrice: 1000 },
    ],
  });

  assert.equal(snapshot.recipientCount, 2);
  assert.equal(snapshot.totalInvestment, 6000);
  assert.equal(snapshot.totalBonus, 300);
  assert.deepEqual(snapshot.recipients.map((recipient) => recipient.bonusAmount), [250, 50]);
});

test("produces a stable hash for the exact confirmed preview", () => {
  const input = {
    periodStart: new Date("2026-11-03T10:00:00.000Z"),
    periodEnd: new Date("2026-11-10T10:00:00.000Z"),
    day: "tuesday" as const,
    percent: 5,
    purchases: [{ sponsorId: 4, sponsorName: "Awa", purchasePrice: 2000 }],
  };

  const original = createWeeklyTeamBonusSnapshot(input);
  assert.equal(createWeeklyTeamBonusSnapshot(input).snapshotHash, original.snapshotHash);
  assert.notEqual(
    createWeeklyTeamBonusSnapshot({ ...input, percent: 6 }).snapshotHash,
    original.snapshotHash,
  );
});

test("returns no credit for invalid inputs", () => {
  assert.equal(calculateWeeklyTeamBonusAmount(0, 5), 0);
  assert.equal(calculateWeeklyTeamBonusAmount(1000, 0), 0);
  assert.equal(calculateWeeklyTeamBonusAmount(1000, 101), 0);
});

test("checks the configured payout day using Philippines local time", () => {
  assert.equal(getWeeklyTeamBonusWeekday(new Date("2026-11-10T12:00:00.000Z")), "tuesday");
  assert.equal(getWeeklyTeamBonusWeekday(new Date("2026-11-10T23:30:00.000Z")), "wednesday");
  assert.equal(getWeeklyTeamBonusWeekday(new Date("invalid")), null);
});
