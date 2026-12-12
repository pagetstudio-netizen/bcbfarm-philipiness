import assert from "node:assert/strict";
import test from "node:test";
import { formatCurrency } from "../client/src/lib/countries";
import { getCurrency } from "./sendavapay";

test("customer currency formatting uses PHP directly regardless of country input", () => {
  assert.equal(formatCurrency(1234.56, "PH"), "1,234.56 PHP");
  assert.equal(formatCurrency(1234.56, "TG"), "1,234.56 PHP");
});

test("SendavaPay currency selection defaults to PHP for the Philippines", () => {
  assert.equal(getCurrency("PH"), "PHP");
  assert.equal(getCurrency("UNKNOWN"), "PHP");
});
