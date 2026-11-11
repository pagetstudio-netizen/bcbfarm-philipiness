import assert from "node:assert/strict";
import test from "node:test";
import {
  isSundayInTimeZone,
  isWithinWithdrawalHours,
} from "../shared/withdrawal-hours.ts";

const timeZone = "Africa/Ndjamena";

test("withdrawal hours use Chad time and include the opening boundary", () => {
  assert.equal(
    isWithinWithdrawalHours(new Date("2026-11-11T08:00:00Z"), "9", "17", timeZone),
    true,
  );
  assert.equal(
    isWithinWithdrawalHours(new Date("2026-11-11T07:59:00Z"), "9", "17", timeZone),
    false,
  );
});

test("withdrawal hours exclude the closing boundary", () => {
  assert.equal(
    isWithinWithdrawalHours(new Date("2026-11-11T15:59:00Z"), "9", "17", timeZone),
    true,
  );
  assert.equal(
    isWithinWithdrawalHours(new Date("2026-11-11T16:00:00Z"), "9", "17", timeZone),
    false,
  );
});

test("invalid withdrawal hours or timezone fail explicitly", () => {
  assert.throws(
    () => isWithinWithdrawalHours(new Date(), "17", "9", timeZone),
    /plage horaire/,
  );
  assert.throws(
    () => isWithinWithdrawalHours(new Date(), "9", "17", "Not/AZone"),
    /fuseau horaire/,
  );
});

test("Sunday detection follows the configured Chad timezone", () => {
  assert.equal(isSundayInTimeZone(new Date("2026-11-15T08:00:00Z"), timeZone), true);
  assert.equal(isSundayInTimeZone(new Date("2026-11-14T22:59:00Z"), timeZone), false);
  assert.equal(isSundayInTimeZone(new Date("2026-11-15T23:00:00Z"), timeZone), false);
});
