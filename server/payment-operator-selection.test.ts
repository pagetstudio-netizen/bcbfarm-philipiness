import assert from "node:assert/strict";
import test from "node:test";
import { getDefaultPaymentOperator } from "../shared/payment-operator-selection.ts";

test("selects the only available operator by default", () => {
  const onlyOperator = { name: "Moov Money" };
  assert.equal(getDefaultPaymentOperator([onlyOperator], null), onlyOperator);
});

test("does not preselect when several operators are available", () => {
  assert.equal(
    getDefaultPaymentOperator([{ name: "Moov Money" }, { name: "Airtel Money" }], null),
    null,
  );
});

test("preserves an operator already selected by the user", () => {
  const selected = { name: "Airtel Money" };
  assert.equal(getDefaultPaymentOperator([{ name: "Moov Money" }], selected), selected);
});
