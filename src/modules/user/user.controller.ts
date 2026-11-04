import { Request, Response } from "express";
import * as userService from "./user.service";
import type { CreateUserBody, UserIdParams } from "./user.schema";

export async function createUser(req: Request, res: Response): Promise<void> {
  const user = await userService.createUser(req.body as CreateUserBody);
  res.status(201).json({ data: user });
}

export async function listUsers(_req: Request, res: Response): Promise<void> {
  const users = await userService.listUsers();
  res.json({ data: users });
}

export async function listUserChats(req: Request, res: Response): Promise<void> {
  const { userId } = req.params as unknown as UserIdParams;
  const chats = await userService.listUserChats(userId);
  res.json({ data: chats });
}
