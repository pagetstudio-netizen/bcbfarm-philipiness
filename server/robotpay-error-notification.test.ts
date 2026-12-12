import assert from "node:assert/strict";
import test from "node:test";
import {
  buildInpayErrorNotification,
  buildRobotPayErrorNotification,
} from "./telegram";

test("RobotPay failure notifications explain the issue without technical details or secrets", () => {
  const message = buildRobotPayErrorNotification({
    path: "/api/drimpay/payin",
    method: "POST",
    status: 502,
    userId: 42,
    amount: 3000,
    country: "PH",
    operator: "Configured mobile wallet",
    error: "Request failed: Bearer abc.def and dp_live_sk_123456",
  });

  assert.match(message, /Payment failed/);
  assert.match(message, /Account: #42/);
  assert.match(message, /Country: PH/);
  assert.match(message, /Operator: Configured mobile wallet/);
  assert.match(message, /The payment service encountered a problem/);
  assert.doesNotMatch(message, /Erreur réelle|Statut HTTP|\/api\/drimpay|Request failed/);
  assert.doesNotMatch(message, /abc\.def|dp_live_sk_123456/);
});

test("RobotPay insufficient-balance alerts use a clear English sentence", () => {
  const message = buildRobotPayErrorNotification({
    path: "/api/pay",
    method: "POST",
    status: 400,
    error: "Insufficient balance",
  });

  assert.match(message, /Your available balance is too low to make this payment/);
  assert.doesNotMatch(message, /\/api\/pay|Statut HTTP|400/);
});

test("InPay failure notifications omit request payloads and use clear English", () => {
  const message = buildInpayErrorNotification({
    operation: "Withdrawal payout",
    error: "ECONNREFUSED: socket hang up",
    country: "PH",
    recordId: 17,
  });

  assert.match(message, /InPay operation failed/);
  assert.match(message, /Action: Withdrawal payout/);
  assert.match(message, /Country: PH/);
  assert.match(message, /Connection to the payment service failed/);
  assert.doesNotMatch(message, /ECONNREFUSED|Données envoyées|URL de requête|Erreur exacte/);
});
