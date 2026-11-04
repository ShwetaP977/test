import { z } from "zod";

export const createChatBody = z
  .object({
    userAId: z.string().uuid(),
    userBId: z.string().uuid(),
  })
  .refine((v) => v.userAId !== v.userBId, {
    message: "userAId and userBId must be different",
    path: ["userBId"],
  });
export type CreateChatBody = z.infer<typeof createChatBody>;

export const createGroupChatBody = z.object({
  name: z.string().trim().min(1).max(100),
  createdBy: z.string().uuid(),
  memberIds: z.array(z.string().uuid()).min(2).max(200),
});
export type CreateGroupChatBody = z.infer<typeof createGroupChatBody>;

export const chatIdParams = z.object({
  chatId: z.string().uuid(),
});
export type ChatIdParams = z.infer<typeof chatIdParams>;
