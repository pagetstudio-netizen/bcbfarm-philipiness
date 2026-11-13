import assert from "node:assert/strict";
import test from "node:test";
import { getAdminPassword } from "./admin-config";

test("uses the standard administrator password secret when present", () => {
  assert.equal(
    getAdminPassword({
      ADMIN_PASSWORD: "standard-secret",
      ADMIN_PASSWORLD: "legacy-secret",
    }),
    "standard-secret",
  );
});

test("accepts the existing ADMIN_PASSWORLD secret name", () => {
  assert.equal(
    getAdminPassword({ ADMIN_PASSWORLD: "configured-secret" }),
    "configured-secret",
  );
});

test("returns no password when neither administrator secret is set", () => {
  assert.equal(getAdminPassword({}), undefined);
});
