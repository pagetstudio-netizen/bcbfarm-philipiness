import assert from "node:assert/strict";
import test from "node:test";
import { loginSchema, registerSchema } from "@shared/schema";

test("login accepts a phone, country, and password without a visual code", () => {
  const result = loginSchema.safeParse({
    phone: "+639171234567",
    country: "PH",
    password: "correct-password",
  });

  assert.equal(result.success, true);
});

test("registration requires matching password confirmation", () => {
  const base = {
    fullName: "Test User",
    phone: "+639171234567",
    country: "PH",
    password: "correct-password",
    invitationCode: "",
  };

  assert.equal(
    registerSchema.safeParse({ ...base, confirmPassword: "correct-password" }).success,
    true,
  );
  assert.equal(
    registerSchema.safeParse({ ...base, confirmPassword: "different-password" }).success,
    false,
  );
  assert.equal(registerSchema.safeParse(base).success, false);
});
