import assert from "node:assert/strict";
import test from "node:test";
import { buildDirectReferralCounts } from "./team-details-referrals";

test("builds direct referral counts and includes members with no referrals", () => {
  const counts = buildDirectReferralCounts(
    ["LV1-A", "LV2-B", "LV3-C"],
    [
      { referredBy: "LV1-A" },
      { referredBy: "LV1-A" },
      { referredBy: "LV2-B" },
      { referredBy: null },
      { referredBy: "OUTSIDE" },
    ],
  );

  assert.deepEqual([...counts.entries()], [
    ["LV1-A", 2],
    ["LV2-B", 1],
    ["LV3-C", 0],
  ]);
});
