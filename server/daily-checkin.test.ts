import assert from "node:assert/strict";
import test from "node:test";
import {
  getDailyCheckinBonus,
  getLocalDayStart,
  isDailyCheckinAlreadyClaimedToday,
} from "./daily-checkin-policy";

test("daily check-in bonus is read from its database setting", () => {
  assert.equal(getDailyCheckinBonus("20"), 20);
});

test("missing or invalid daily check-in settings fail explicitly", () => {
  assert.throws(() => getDailyCheckinBonus(null), /n’est pas configuré correctement/);
  assert.throws(() => getDailyCheckinBonus("20.5"), /n’est pas configuré correctement/);
});

test("a user who has not claimed can collect today's bonus", () => {
  const now = new Date(2026, 9, 28, 14, 30);

  assert.equal(isDailyCheckinAlreadyClaimedToday(null, now), false);
  assert.equal(isDailyCheckinAlreadyClaimedToday(undefined, now), false);
});

test("a claim blocks another claim on the same local calendar day", () => {
  const now = new Date(2026, 9, 28, 14, 30);
  const claimedToday = new Date(2026, 9, 28, 0, 0);

  assert.equal(isDailyCheckinAlreadyClaimedToday(claimedToday, now), true);
  assert.equal(isDailyCheckinAlreadyClaimedToday(claimedToday.toISOString(), now), true);
});

test("the daily check-in becomes available again after local midnight", () => {
  const yesterday = new Date(2026, 9, 27, 23, 59);
  const today = new Date(2026, 9, 28, 0, 0);

  assert.equal(isDailyCheckinAlreadyClaimedToday(yesterday, today), false);
  assert.equal(getLocalDayStart(today).getTime(), today.getTime());
});
