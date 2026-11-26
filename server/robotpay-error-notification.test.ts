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
    country: "TG",
    operator: "Moov Africa Togo",
    error: "Request failed: Bearer abc.def and dp_live_sk_123456",
  });

  assert.match(message, /Paiement non abouti/);
  assert.match(message, /Compte concerné : #42/);
  assert.match(message, /Pays : TG/);
  assert.match(message, /Opérateur : Moov Africa Togo/);
  assert.match(message, /Le service de paiement rencontre un problème/);
  assert.doesNotMatch(message, /Erreur réelle|Statut HTTP|\/api\/drimpay|Request failed/);
  assert.doesNotMatch(message, /abc\.def|dp_live_sk_123456/);
});

test("RobotPay insufficient-balance alerts use a clear French sentence", () => {
  const message = buildRobotPayErrorNotification({
    path: "/api/pay",
    method: "POST",
    status: 400,
    error: "Solde insuffisant",
  });

  assert.match(message, /Le solde disponible ne suffit pas pour effectuer ce paiement/);
  assert.doesNotMatch(message, /\/api\/pay|Statut HTTP|400/);
});

test("InPay failure notifications omit request payloads and use clear French", () => {
  const message = buildInpayErrorNotification({
    operation: "Retrait payout",
    error: "ECONNREFUSED: socket hang up",
    country: "TG",
    recordId: 17,
  });

  assert.match(message, /Opération InPay non aboutie/);
  assert.match(message, /Action : Envoi d’un retrait/);
  assert.match(message, /Pays : TG/);
  assert.match(message, /La connexion au service de paiement a échoué/);
  assert.doesNotMatch(message, /ECONNREFUSED|Données envoyées|URL de requête|Erreur exacte/);
});
