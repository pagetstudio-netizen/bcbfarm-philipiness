import test from "node:test";
import assert from "node:assert/strict";
import { buildReferralLink, getReferralCodeFromHash } from "../client/src/lib/referral-link";

test("referral links use the bcbfarm hash route and invite parameter", () => {
  assert.equal(
    buildReferralLink("https://bcbfarm.example", "15859178"),
    "https://bcbfarm.example/#/pages/index/bcbfarm?invite=15859178",
  );
});

test("the invite code is read from the hash route query", () => {
  assert.equal(
    getReferralCodeFromHash("#/pages/index/bcbfarm?invite=15859178"),
    "15859178",
  );
  assert.equal(getReferralCodeFromHash("#/pages/index/bcbfarm"), "");
});
