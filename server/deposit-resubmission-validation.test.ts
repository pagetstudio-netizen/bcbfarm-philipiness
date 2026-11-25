import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_DEPOSIT_RESUBMISSION_DESCRIPTION_LENGTH,
  MAX_DEPOSIT_RESUBMISSION_IMAGE_LENGTH,
  canResubmitDeposit,
} from "@shared/deposit-resubmission";
import { validateDepositResubmission } from "./deposit-resubmission-validation";

test("deposit resubmission requires a description and supported payment image", () => {
  assert.deepEqual(validateDepositResubmission({
    description: "  Paiement effectué depuis mon numéro.  ",
    screenshot: "data:image/jpeg;base64,aGVsbG8=",
  }), {
    valid: true,
    data: {
      description: "Paiement effectué depuis mon numéro.",
      screenshot: "data:image/jpeg;base64,aGVsbG8=",
    },
  });
  assert.equal(validateDepositResubmission({ description: " ", screenshot: "" }).valid, false);
  assert.equal(
    validateDepositResubmission({
      description: "Paiement effectué",
      screenshot: "data:image/svg+xml;base64,PHN2Zz4=",
    }).valid,
    false,
  );
});

test("deposit resubmission enforces description and image limits", () => {
  assert.equal(
    validateDepositResubmission({
      description: "x".repeat(MAX_DEPOSIT_RESUBMISSION_DESCRIPTION_LENGTH + 1),
      screenshot: "data:image/png;base64,aGVsbG8=",
    }).valid,
    false,
  );
  assert.equal(
    validateDepositResubmission({
      description: "Paiement effectué",
      screenshot: `data:image/png;base64,${"A".repeat(MAX_DEPOSIT_RESUBMISSION_IMAGE_LENGTH)}`,
    }).valid,
    false,
  );
});

test("only failed, cancelled, or rejected deposits can be resubmitted", () => {
  assert.equal(canResubmitDeposit("FAILED"), true);
  assert.equal(canResubmitDeposit("cancelled"), true);
  assert.equal(canResubmitDeposit("rejected"), true);
  assert.equal(canResubmitDeposit("pending"), false);
  assert.equal(canResubmitDeposit("approved"), false);
});
