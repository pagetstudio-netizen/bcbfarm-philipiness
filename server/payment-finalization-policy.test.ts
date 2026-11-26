import assert from "node:assert/strict";
import test from "node:test";
import { canAdminReapproveRejectedDeposit } from "./payment-finalization-policy";

test("only a super administrator can reapprove a rejected deposit", () => {
  assert.equal(canAdminReapproveRejectedDeposit({ isAdmin: true, isSuperAdmin: true }), true);
  assert.equal(canAdminReapproveRejectedDeposit({ isAdmin: true, isSuperAdmin: true, isBanned: true }), false);
  assert.equal(canAdminReapproveRejectedDeposit({ isAdmin: true, isSuperAdmin: false }), false);
  assert.equal(canAdminReapproveRejectedDeposit({ isAdmin: false, isSuperAdmin: false }), false);
  assert.equal(canAdminReapproveRejectedDeposit(undefined), false);
});
