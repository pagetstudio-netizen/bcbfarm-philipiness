import assert from "node:assert/strict";
import test from "node:test";
import {
  ADMIN_PIN_VERIFICATION_TTL_MS,
  canAccessBankerRoute,
  canNonSuperAdminAccessAdminRoute,
  canNonSuperAdminAccessBankerRoute,
  hasAdminPinVerification,
} from "./admin-access";

test("admin PIN verification is enforced by the server unless explicitly disabled", () => {
  const admin = { id: 12, isAdminPasswordRequired: true };
  const now = 1_800_000_000_000;
  assert.equal(hasAdminPinVerification(admin, {}), false);
  assert.equal(hasAdminPinVerification(admin, { adminPinVerifiedForUserId: 12, adminPinVerifiedAt: now }, now), true);
  assert.equal(hasAdminPinVerification(admin, { adminPinVerifiedForUserId: 12, adminPinVerifiedAt: now - ADMIN_PIN_VERIFICATION_TTL_MS - 1 }, now), false);
  assert.equal(hasAdminPinVerification(admin, { adminPinVerifiedForUserId: 12, adminPinVerifiedAt: now + 1 }, now), false);
  assert.equal(hasAdminPinVerification(admin, { adminPinVerifiedForUserId: 11, adminPinVerifiedAt: now }, now), false);
  assert.equal(hasAdminPinVerification({ ...admin, isAdminPasswordRequired: false }, {}), true);
});

test("non-super admins can manage the admin tabs except settings", () => {
  assert.equal(canNonSuperAdminAccessAdminRoute("GET", "/api/admin/stats?startDate=2026-01-01"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("PATCH", "/api/admin/tasks/4"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("DELETE", "/api/admin/tasks/4"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("GET", "/api/admin/deposits?status=all"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("GET", "/api/admin/deposits/18/claudepay/support-info"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/deposits/18/approve"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("GET", "/api/admin/withdrawals?status=all"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("GET", "/api/admin/withdrawals/18/claudepay/support-info"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/withdrawals/18/approve"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("GET", "/api/admin/withdrawal-proofs"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/withdrawal-proofs/18/approve"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/withdrawal-proofs/18/reject"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/withdrawals/18/ppaypros/status"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/withdrawals/18/drimpay/status/"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("GET", "/api/admin/users?page=1"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/users/18/password"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("GET", "/api/admin/products/all"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("PATCH", "/api/admin/products/3"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("GET", "/api/admin/payment-numbers/statistics"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("PUT", "/api/admin/countries/2"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/gift-codes"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("DELETE", "/api/admin/blocked-ips/192.0.2.1"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("GET", "/api/admin/announcements"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/announcements"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("PUT", "/api/admin/announcements/9a8b-7c6d"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("DELETE", "/api/admin/announcements/9a8b-7c6d"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("PATCH", "/api/admin/announcements/9a8b-7c6d"), false);

  assert.equal(canNonSuperAdminAccessAdminRoute("GET", "/api/admin/settings"), false);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/settings"), false);
  assert.equal(canNonSuperAdminAccessAdminRoute("GET", "/api/admin/audit-logs"), false);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/team-bonus/confirm"), false);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/reset-stats"), false);
  assert.equal(canNonSuperAdminAccessAdminRoute("DELETE", "/api/admin/users/18"), false);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/users/18/toggle-admin"), false);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/withdrawals/18/not-a-withdrawal-action"), false);
  assert.equal(canNonSuperAdminAccessAdminRoute("DELETE", "/api/admin/withdrawals/18/reject"), false);
  assert.equal(canNonSuperAdminAccessAdminRoute("DELETE", "/api/admin/tasks/not-a-number"), false);
  assert.equal(canNonSuperAdminAccessAdminRoute("GET", "/api/admin/unknown"), false);
});

test("current administrator deposit approval permissions stay unchanged", () => {
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/deposits/18/approve"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/deposits/18/reject"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/users/18/balance"), true);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/users/18/toggle-admin"), false);
  assert.equal(canNonSuperAdminAccessAdminRoute("POST", "/api/admin/users/18/toggle-super-admin"), false);
});

test("non-super admins cannot access banker deposit routes", () => {
  assert.equal(canNonSuperAdminAccessBankerRoute("GET", "/api/banker/withdrawals"), true);
  assert.equal(canNonSuperAdminAccessBankerRoute("POST", "/api/banker/withdrawals/18/reject"), true);
  assert.equal(canNonSuperAdminAccessBankerRoute("GET", "/api/banker/deposits"), false);
  assert.equal(canNonSuperAdminAccessBankerRoute("POST", "/api/banker/deposits/18/approve"), false);
});

test("bankers can use known panel routes but not add balance-mutation routes", () => {
  const banker = { isAdmin: false, isSuperAdmin: false, isBanker: true };
  assert.equal(canAccessBankerRoute(banker, "GET", "/api/banker/deposits"), true);
  assert.equal(canAccessBankerRoute(banker, "GET", "/api/banker/users?search=amina"), true);
  assert.equal(canAccessBankerRoute(banker, "POST", "/api/banker/deposits/18/approve"), true);
  assert.equal(canAccessBankerRoute(banker, "POST", "/api/banker/users/18/balance"), false);

  const ordinaryUser = { isAdmin: false, isSuperAdmin: false, isBanker: false };
  assert.equal(canAccessBankerRoute(ordinaryUser, "GET", "/api/banker/users"), false);

  const nonSuperAdmin = { isAdmin: true, isSuperAdmin: false, isBanker: false };
  assert.equal(canAccessBankerRoute(nonSuperAdmin, "GET", "/api/banker/withdrawals"), true);
  assert.equal(canAccessBankerRoute(nonSuperAdmin, "GET", "/api/banker/deposits"), false);

  const hybridBanker = { isAdmin: true, isSuperAdmin: false, isBanker: true };
  assert.equal(canAccessBankerRoute(hybridBanker, "GET", "/api/banker/deposits"), true);
});
