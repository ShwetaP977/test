import { query } from "../../config/db";
import { NotFoundError } from "../../utils/errors";
import type { CreateUserBody } from "./user.schema";
import type { User, UserChatSummary } from "./user.types";

interface UserRow {
  id: string;
  name: string;
  email: string;
  created_at: Date;
}

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.created_at,
  };
}

export async function createUser(input: CreateUserBody): Promise<User> {
  const { rows } = await query<UserRow>(
    `INSERT INTO users (name, email)
     VALUES ($1, $2)
     RETURNING id, name, email, created_at`,
    [input.name, input.email],
  );
  return mapUser(rows[0]!);
}

export async function getUserById(userId: string): Promise<User> {
  const { rows } = await query<UserRow>(
    `SELECT id, name, email, created_at FROM users WHERE id = $1`,
    [userId],
  );
  if (rows.length === 0) throw new NotFoundError(`User ${userId} not found`);
  return mapUser(rows[0]!);
}

export async function listUsers(): Promise<User[]> {
  const { rows } = await query<UserRow>(
    `SELECT id, name, email, created_at FROM users ORDER BY created_at DESC LIMIT 200`,
  );
  return rows.map(mapUser);
}

interface ChatWithMembersRow {
  chat_id: string;
  type: "direct" | "group";
  name: string | null;
  created_at: Date;
  member_ids: string[];
}

export async function listUserChats(userId: string): Promise<UserChatSummary[]> {
  // Ensure user exists for a clean 404.
  await getUserById(userId);

  const { rows } = await query<ChatWithMembersRow>(
    `SELECT c.id AS chat_id,
            c.type,
            c.name,
            c.created_at,
            ARRAY(
              SELECT cm2.user_id::text
              FROM chat_members cm2
              WHERE cm2.chat_id = c.id
              ORDER BY cm2.joined_at
            ) AS member_ids
     FROM chats c
     JOIN chat_members cm ON cm.chat_id = c.id
     WHERE cm.user_id = $1
     ORDER BY c.created_at DESC`,
    [userId],
  );

  return rows.map((r) => ({
    chatId: r.chat_id,
    type: r.type,
    name: r.name,
    createdAt: r.created_at,
    memberIds: r.member_ids,
  }));
}
