import assert from "node:assert/strict";
import test from "node:test";
import { getPageMetadata } from "../client/src/lib/page-metadata";

test("main user pages have short English titles and the BCB Farm description", () => {
  assert.equal(getPageMetadata("/").title, "Home");
  assert.equal(getPageMetadata("/team").title, "Share");
  assert.equal(getPageMetadata("/tasks").title, "Tasks");
  assert.equal(getPageMetadata("/withdrawal").title, "Withdrawal");

  for (const path of ["/", "/team", "/tasks", "/withdrawal"]) {
    const metadata = getPageMetadata(path);
    assert.ok(metadata.description.length > 0);
    assert.match(metadata.description, /BCB Farm/);
    assert.match(metadata.description, /modern poultry farming/i);
  }
});

test("RobotPay keeps its previous page description", () => {
  assert.match(getPageMetadata("/robotpay").description, /Scottish gold exploration company/);
});

test("metadata handles product details, admin routes, and query strings", () => {
  assert.equal(getPageMetadata("/products/12?from=home").title, "Product details");
  assert.equal(getPageMetadata("/mgmt-1np5g23g12/users").title, "Administration");
  assert.equal(getPageMetadata("/history?tab=deposits").title, "Asset details");
  assert.equal(getPageMetadata("/my-team?level=1").title, "My team");
});
