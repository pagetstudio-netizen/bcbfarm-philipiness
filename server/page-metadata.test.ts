import assert from "node:assert/strict";
import test from "node:test";
import { getPageMetadata } from "../client/src/lib/page-metadata";

test("main user pages have short French titles and the BCB Farm description", () => {
  assert.equal(getPageMetadata("/").title, "Accueil");
  assert.equal(getPageMetadata("/team").title, "Partager");
  assert.equal(getPageMetadata("/tasks").title, "Tâche");
  assert.equal(getPageMetadata("/withdrawal").title, "Retrait");

  for (const path of ["/", "/team", "/tasks", "/withdrawal"]) {
    const metadata = getPageMetadata(path);
    assert.ok(metadata.description.length > 0);
    assert.match(metadata.description, /BCB Farm/);
    assert.match(metadata.description, /élevage moderne de volailles/i);
  }
});

test("RobotPay keeps its previous page description", () => {
  assert.match(getPageMetadata("/robotpay").description, /Scottish gold exploration company/);
});

test("metadata handles product details, admin routes, and query strings", () => {
  assert.equal(getPageMetadata("/products/12?from=home").title, "Détail du produit");
  assert.equal(getPageMetadata("/mgmt-1np5g23g12/users").title, "Administration");
  assert.equal(getPageMetadata("/history?tab=deposits").title, "Détails de l’actif");
  assert.equal(getPageMetadata("/my-team?level=1").title, "Mon équipe");
});
