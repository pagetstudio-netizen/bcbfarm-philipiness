import assert from "node:assert/strict";
import test from "node:test";
import { MAX_WITHDRAWAL_PROOF_COMMENT_LENGTH, MAX_WITHDRAWAL_PROOF_IMAGE_LENGTH } from "@shared/withdrawal-proof";
import { validateWithdrawalProof } from "./withdrawal-proof-validation";

test("withdrawal proofs accept a comment and supported screenshot", () => {
  assert.deepEqual(validateWithdrawalProof({
    comment: "  Retrait bien reçu, merci.  ",
    screenshot: "data:image/jpeg;base64,aGVsbG8=",
  }), {
    valid: true,
    comment: "Retrait bien reçu, merci.",
    screenshot: "data:image/jpeg;base64,aGVsbG8=",
  });
});

test("withdrawal proofs require both the comment and screenshot", () => {
  assert.equal(validateWithdrawalProof({ comment: "", screenshot: "" }).valid, false);
  assert.equal(
    validateWithdrawalProof({
      comment: "Retrait reçu",
      screenshot: "data:image/svg+xml;base64,PHN2Zz4=",
    }).valid,
    false,
  );
});

test("withdrawal proofs enforce comment and image size limits", () => {
  assert.equal(
    validateWithdrawalProof({
      comment: "x".repeat(MAX_WITHDRAWAL_PROOF_COMMENT_LENGTH + 1),
      screenshot: "data:image/png;base64,aGVsbG8=",
    }).valid,
    false,
  );
  assert.equal(
    validateWithdrawalProof({
      comment: "Retrait reçu",
      screenshot: `data:image/png;base64,${"A".repeat(MAX_WITHDRAWAL_PROOF_IMAGE_LENGTH)}`,
    }).valid,
    false,
  );
});
