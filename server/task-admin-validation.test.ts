import assert from "node:assert/strict";
import test from "node:test";
import { invitationTaskUpdateSchema } from "./task-admin-validation";

test("validates editable invitation task fields", () => {
  assert.deepEqual(invitationTaskUpdateSchema.parse({
    description: "  Inviter 7 utilisateurs valides  ",
    requiredInvites: 7,
    reward: 3000,
  }), {
    description: "Inviter 7 utilisateurs valides",
    requiredInvites: 7,
    reward: 3000,
  });
});

test("rejects invalid thresholds, rewards, and unexpected task fields", () => {
  assert.equal(invitationTaskUpdateSchema.safeParse({
    description: "Inviter",
    requiredInvites: 0,
    reward: 100,
  }).success, false);
  assert.equal(invitationTaskUpdateSchema.safeParse({
    description: "Inviter",
    requiredInvites: 1,
    reward: -100,
  }).success, false);
  assert.equal(invitationTaskUpdateSchema.safeParse({
    description: "Inviter",
    requiredInvites: 1,
    reward: 100,
    name: "other-task",
  }).success, false);
});
