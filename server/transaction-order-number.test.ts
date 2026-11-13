import assert from "node:assert/strict";
import test from "node:test";
import { getTransactionOrderNumber } from "../shared/transaction-order-number.ts";

test("deposit confirmations use the shared transaction order reference", () => {
  assert.equal(getTransactionOrderNumber("deposit", 2), "deqmsll-d-000002");
});
