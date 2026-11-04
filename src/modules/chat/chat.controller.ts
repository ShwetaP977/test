import { Request, Response } from "express";
import * as chatService from "./chat.service";
import type { ChatIdParams, CreateChatBody, CreateGroupChatBody } from "./chat.schema";

export async function createOrGetChat(req: Request, res: Response): Promise<void> {
  const chat = await chatService.createOrGetDirectChat(req.body as CreateChatBody);
  res.status(200).json({
    data: { chatId: chat.id, chat },
  });
}

export async function createGroupChat(req: Request, res: Response): Promise<void> {
  const chat = await chatService.createGroupChat(req.body as CreateGroupChatBody);
  res.status(201).json({ data: { chatId: chat.id, chat } });
}

export async function getChat(req: Request, res: Response): Promise<void> {
  const { chatId } = req.params as unknown as ChatIdParams;
  const chat = await chatService.getChatById(chatId);
  res.json({ data: chat });
}
