import { query, withTransaction } from "../../config/db";
import { NotFoundError, BadRequestError } from "../../utils/errors";
import type { Chat } from "./chat.types";
import type { CreateChatBody, CreateGroupChatBody } from "./chat.schema";

interface ChatRow {
  id: string;
  type: "direct" | "group";
  name: string | null;
  created_by: string | null;
  created_at: Date;
}

async function loadChat(chatId: string): Promise<Chat> {
  const chatRes = await query<ChatRow>(
    `SELECT id, type, name, created_by, created_at FROM chats WHERE id = $1`,
    [chatId],
  );
  if (chatRes.rows.length === 0) throw new NotFoundError(`Chat ${chatId} not found`);
  const row = chatRes.rows[0]!;

  const membersRes = await query<{ user_id: string }>(
    `SELECT user_id FROM chat_members WHERE chat_id = $1 ORDER BY joined_at`,
    [chatId],
  );
  return {
    id: row.id,
    type: row.type,
    name: row.name,
    createdBy: row.created_by,
    createdAt: row.created_at,
    memberIds: membersRes.rows.map((m) => m.user_id),
  };
}

export async function getChatById(chatId: string): Promise<Chat> {
  return loadChat(chatId);
}

export async function assertUsersExist(userIds: string[]): Promise<void> {
  const unique = Array.from(new Set(userIds));
  const { rows } = await query<{ id: string }>(
    `SELECT id FROM users WHERE id = ANY($1::uuid[])`,
    [unique],
  );
  if (rows.length !== unique.length) {
    const found = new Set(rows.map((r) => r.id));
    const missing = unique.filter((u) => !found.has(u));
    throw new NotFoundError(`Users not found: ${missing.join(", ")}`);
  }
}

export async function findDirectChatBetween(
  userAId: string,
  userBId: string,
): Promise<Chat | null> {
  const { rows } = await query<{ chat_id: string }>(
    `SELECT c.id AS chat_id
     FROM chats c
     JOIN chat_members cm1 ON cm1.chat_id = c.id AND cm1.user_id = $1
     JOIN chat_members cm2 ON cm2.chat_id = c.id AND cm2.user_id = $2
     WHERE c.type = 'direct'
     LIMIT 1`,
    [userAId, userBId],
  );
  if (rows.length === 0) return null;
  return loadChat(rows[0]!.chat_id);
}

export async function createOrGetDirectChat(input: CreateChatBody): Promise<Chat> {
  await assertUsersExist([input.userAId, input.userBId]);

  const existing = await findDirectChatBetween(input.userAId, input.userBId);
  if (existing) return existing;

  const chatId = await withTransaction(async (client) => {
    const chatInsert = await client.query<{ id: string }>(
      `INSERT INTO chats (type, created_by) VALUES ('direct', $1) RETURNING id`,
      [input.userAId],
    );
    const newId = chatInsert.rows[0]!.id;
    await client.query(
      `INSERT INTO chat_members (chat_id, user_id) VALUES ($1, $2), ($1, $3)`,
      [newId, input.userAId, input.userBId],
    );
    return newId;
  });

  return loadChat(chatId);
}

export async function createGroupChat(input: CreateGroupChatBody): Promise<Chat> {
  if (!input.memberIds.includes(input.createdBy)) {
    throw new BadRequestError("createdBy must be included in memberIds");
  }
  await assertUsersExist(input.memberIds);

  const chatId = await withTransaction(async (client) => {
    const chatInsert = await client.query<{ id: string }>(
      `INSERT INTO chats (type, name, created_by) VALUES ('group', $1, $2) RETURNING id`,
      [input.name, input.createdBy],
    );
    const newId = chatInsert.rows[0]!.id;

    const uniqueMembers = Array.from(new Set(input.memberIds));
    const valueExprs: string[] = [];
    const params: unknown[] = [newId];
    for (const uid of uniqueMembers) {
      const role = uid === input.createdBy ? "admin" : "member";
      params.push(uid, role);
      valueExprs.push(`($1, $${params.length - 1}, $${params.length})`);
    }
    await client.query(
      `INSERT INTO chat_members (chat_id, user_id, role) VALUES ${valueExprs.join(", ")}`,
      params,
    );
    return newId;
  });

  return loadChat(chatId);
}

export async function assertUserIsMember(chatId: string, userId: string): Promise<void> {
  const { rows } = await query<{ chat_id: string }>(
    `SELECT chat_id FROM chat_members WHERE chat_id = $1 AND user_id = $2`,
    [chatId, userId],
  );
  if (rows.length === 0) {
    throw new BadRequestError(`User ${userId} is not a member of chat ${chatId}`);
  }
}
