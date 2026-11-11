import test from "node:test";
import assert from "node:assert/strict";
import { resolvePaymentUssdCode } from "../shared/payment-ussd.ts";

test("payment USSD templates receive the prefilled deposit amount", () => {
  assert.equal(
    resolvePaymentUssdCode("*145*5*{montant}*1442213#", 3000),
    "*145*5*3000*1442213#",
  );
  assert.equal(
    resolvePaymentUssdCode("*145*5*{amount}*1442213#", 7500),
    "*145*5*7500*1442213#",
  );
});

test("payment USSD codes without a placeholder remain unchanged", () => {
  assert.equal(resolvePaymentUssdCode("*150*10#", 3000), "*150*10#");
});

test("invalid amounts do not produce dialable payment USSD codes", () => {
  assert.equal(resolvePaymentUssdCode("*145*5*{montant}#", 0), "");
  assert.equal(resolvePaymentUssdCode("*145*5*{montant}#", Number.NaN), "");
});
