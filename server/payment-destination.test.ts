import test from "node:test";
import assert from "node:assert/strict";
import { normalizePaymentDestination } from "./payment-destination.ts";

test("payment destinations accept short numeric agent IDs", () => {
  assert.equal(normalizePaymentDestination("1442213"), "1442213");
});

test("payment destinations accept and normalize formatted phone numbers", () => {
  assert.equal(normalizePaymentDestination("+235 99-00-00-00"), "+23599000000");
});

test("payment destinations reject empty or non-numeric values", () => {
  assert.throws(() => normalizePaymentDestination(""), /numéro du destinataire/i);
  assert.throws(() => normalizePaymentDestination("AGENT-1"), /numéro du destinataire/i);
  assert.throws(() => normalizePaymentDestination("12"), /numéro du destinataire/i);
});
