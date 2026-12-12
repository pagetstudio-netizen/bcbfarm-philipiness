import assert from "node:assert/strict";
import test from "node:test";
import {
  isSundayInTimeZone,
  isWithinWithdrawalHours,
} from "../shared/withdrawal-hours.ts";

const timeZone = "Asia/Manila";

test("withdrawal hours use Philippines time and include the opening boundary", () => {
  assert.equal(
    isWithinWithdrawalHours(new Date("2026-11-11T01:00:00Z"), "9", "17", timeZone),
    true,
  );
  assert.equal(
    isWithinWithdrawalHours(new Date("2026-11-11T00:59:00Z"), "9", "17", timeZone),
    false,
  );
});

test("withdrawal hours exclude the closing boundary", () => {
  assert.equal(
    isWithinWithdrawalHours(new Date("2026-11-11T08:59:00Z"), "9", "17", timeZone),
    true,
  );
  assert.equal(
    isWithinWithdrawalHours(new Date("2026-11-11T09:00:00Z"), "9", "17", timeZone),
    false,
  );
});

test("invalid withdrawal hours or timezone fail explicitly", () => {
  assert.throws(
    () => isWithinWithdrawalHours(new Date(), "17", "9", timeZone),
    /withdrawal hours/,
  );
  assert.throws(
    () => isWithinWithdrawalHours(new Date(), "9", "17", "Not/AZone"),
    /withdrawal timezone/,
  );
});

test("Sunday detection follows the configured Philippines timezone", () => {
  assert.equal(isSundayInTimeZone(new Date("2026-11-15T08:00:00Z"), timeZone), true);
  assert.equal(isSundayInTimeZone(new Date("2026-11-14T15:59:00Z"), timeZone), false);
  assert.equal(isSundayInTimeZone(new Date("2026-11-15T16:00:00Z"), timeZone), false);
});
