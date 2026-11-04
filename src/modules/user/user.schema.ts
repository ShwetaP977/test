import { z } from "zod";

export const createUserBody = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
});
export type CreateUserBody = z.infer<typeof createUserBody>;

export const userIdParams = z.object({
  userId: z.string().uuid(),
});
export type UserIdParams = z.infer<typeof userIdParams>;
