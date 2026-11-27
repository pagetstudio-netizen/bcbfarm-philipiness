import assert from "node:assert/strict";
import test from "node:test";
import {
  mayProvisionExistingAdmin,
  resolveAdminBootstrapPhone,
} from "./admin-bootstrap-policy";

test("production startup never falls back to a hardcoded administrator phone", () => {
  assert.equal(resolveAdminBootstrapPhone(undefined, "production"), undefined);
  assert.equal(resolveAdminBootstrapPhone(undefined, undefined), undefined);
  assert.equal(resolveAdminBootstrapPhone("   ", "production"), undefined);
});

test("an explicitly configured administrator phone works in every environment", () => {
  assert.equal(resolveAdminBootstrapPhone("  22890000000  ", "production"), "22890000000");
});

test("development keeps its existing administrator bootstrap fallback", () => {
  assert.equal(resolveAdminBootstrapPhone(undefined, "development"), "99935673");
});

test("startup never promotes an existing ordinary account", () => {
  assert.equal(mayProvisionExistingAdmin({ isAdmin: false, isSuperAdmin: false }), false);
});

test("existing admin accounts keep their bootstrap path without losing their role", () => {
  assert.equal(mayProvisionExistingAdmin({ isAdmin: true, isSuperAdmin: false }), true);
  assert.equal(mayProvisionExistingAdmin({ isAdmin: true, isSuperAdmin: true }), true);
});
