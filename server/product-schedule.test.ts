import assert from "node:assert/strict";
import { test } from "node:test";
import { isProductAvailableForCountry, isValidLaunchSchedule } from "./product-schedule";

const scheduledActivity = {
  isActive: true,
  productType: "activity",
  launchDate: "2026-10-07",
  launchTime: "10:00",
};

test("activity launch follows the Philippines local clock", () => {
  const beforeLaunch = new Date("2026-10-07T01:59:00Z");
  const atLaunch = new Date("2026-10-07T02:00:00Z");

  assert.equal(isProductAvailableForCountry(scheduledActivity, "PH", beforeLaunch), false);
  assert.equal(isProductAvailableForCountry(scheduledActivity, "PH", atLaunch), true);
});

test("inactive, invalidly scheduled, and future products are not available", () => {
  assert.equal(isProductAvailableForCountry({ ...scheduledActivity, isActive: false }, "PH", new Date("2026-10-07T02:00:00Z")), false);
  assert.equal(isProductAvailableForCountry({ ...scheduledActivity, launchDate: null }, "PH", new Date("2026-10-07T02:00:00Z")), false);
  assert.equal(isProductAvailableForCountry(scheduledActivity, "PH", new Date("2026-10-06T02:00:00Z")), false);
  assert.equal(isValidLaunchSchedule("2026-02-30", "10:00"), false);
  assert.equal(isValidLaunchSchedule("2026-10-07", "24:00"), false);
});

test("stable products are not delayed by an activity launch schedule", () => {
  assert.equal(isProductAvailableForCountry({
    ...scheduledActivity,
    productType: "stable",
    launchDate: null,
    launchTime: null,
  }, "PH", new Date("2026-10-01T00:00:00Z")), true);
});
