import test from "node:test";
import assert from "node:assert/strict";
import { getProductTitleParts } from "../client/src/lib/product-title";

test("VIP product names separate their title from the egg revenue label", () => {
  assert.deepEqual(
    getProductTitleParts("VIP1 — Revenu des œufs (A)"),
    { title: "VIP1", subtitle: "Revenu des œufs (A)" },
  );
});

test("other product names remain unchanged", () => {
  assert.deepEqual(
    getProductTitleParts("Scotgold AVC1"),
    { title: "Scotgold AVC1", subtitle: "" },
  );
});
