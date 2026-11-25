import { z } from "zod";

export const invitationTaskUpdateSchema = z.object({
  description: z.string().trim().min(1).max(180),
  requiredInvites: z.number().int().min(1).max(2_147_483_647),
  reward: z.number().int().min(0).max(2_147_483_647),
}).strict();

export type InvitationTaskUpdate = z.infer<typeof invitationTaskUpdateSchema>;
