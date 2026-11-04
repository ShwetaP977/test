import { Request, Response } from "express";
import * as messageService from "./message.service";
import type {
  DeleteMessageBody,
  EditMessageBody,
  LastSeenBody,
  ListMessagesQuery,
  MarkReadBody,
  SendMessageBody,
} from "./message.schema";

export async function sendMessage(req: Request, res: Response): Promise<void> {
  const { chatId } = req.params as { chatId: string };
  const msg = await messageService.sendMessage(chatId, req.body as SendMessageBody);
  res.status(201).json({ data: msg });
}

export async function listMessages(req: Request, res: Response): Promise<void> {
  const { chatId } = req.params as { chatId: string };
  const messages = await messageService.listMessages(
    chatId,
    req.query as unknown as ListMessagesQuery,
  );
  res.json({ data: messages });
}

export async function markRead(req: Request, res: Response): Promise<void> {
  const { chatId, messageId } = req.params as { chatId: string; messageId: string };
  const receipt = await messageService.markMessageRead(chatId, messageId, req.body as MarkReadBody);
  res.status(200).json({ data: receipt });
}

export async function updateLastSeen(req: Request, res: Response): Promise<void> {
  const { chatId } = req.params as { chatId: string };
  const seen = await messageService.updateLastSeen(chatId, req.body as LastSeenBody);
  res.status(200).json({ data: seen });
}

export async function editMessage(req: Request, res: Response): Promise<void> {
  const { chatId, messageId } = req.params as { chatId: string; messageId: string };
  const msg = await messageService.editMessage(chatId, messageId, req.body as EditMessageBody);
  res.json({ data: msg });
}

export async function deleteMessage(req: Request, res: Response): Promise<void> {
  const { chatId, messageId } = req.params as { chatId: string; messageId: string };
  const msg = await messageService.deleteMessage(chatId, messageId, req.body as DeleteMessageBody);
  res.json({ data: msg });
}
