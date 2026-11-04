import { z } from "zod";

export const sendMessageParams = z.object({
  chatId: z.string().uuid(),
});
export const sendMessageBody = z.object({
  senderId: z.string().uuid(),
  text: z.string().trim().min(1).max(4000),
});
export type SendMessageBody = z.infer<typeof sendMessageBody>;

export const listMessagesParams = z.object({
  chatId: z.string().uuid(),
});
export const listMessagesQuery = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  // ISO timestamp for cursor-style pagination (fetch messages older than this).
  before: z.string().datetime().optional(),
});
export type ListMessagesQuery = z.infer<typeof listMessagesQuery>;

export const markReadParams = z.object({
  chatId: z.string().uuid(),
  messageId: z.string().min(1),
});
export const markReadBody = z.object({
  userId: z.string().uuid(),
});
export type MarkReadBody = z.infer<typeof markReadBody>;

export const lastSeenParams = z.object({
  chatId: z.string().uuid(),
});
export const lastSeenBody = z.object({
  userId: z.string().uuid(),
  messageId: z.string().min(1),
});
export type LastSeenBody = z.infer<typeof lastSeenBody>;

export const editMessageParams = z.object({
  chatId: z.string().uuid(),
  messageId: z.string().min(1),
});
export const editMessageBody = z.object({
  senderId: z.string().uuid(),
  text: z.string().trim().min(1).max(4000),
});
export type EditMessageBody = z.infer<typeof editMessageBody>;

export const deleteMessageBody = z.object({
  senderId: z.string().uuid(),
});
export type DeleteMessageBody = z.infer<typeof deleteMessageBody>;
