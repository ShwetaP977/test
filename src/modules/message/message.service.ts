import { admin, firestore, COLLECTIONS } from "../../config/firebase";
import { BadRequestError, ForbiddenError, NotFoundError } from "../../utils/errors";
import * as chatService from "../chat/chat.service";
import type {
  DeleteMessageBody,
  EditMessageBody,
  LastSeenBody,
  ListMessagesQuery,
  MarkReadBody,
  SendMessageBody,
} from "./message.schema";
import type { LastSeen, Message, ReadReceipt } from "./message.types";

function chatDoc(chatId: string): FirebaseFirestore.DocumentReference {
  return firestore.collection(COLLECTIONS.chats).doc(chatId);
}

function messagesCol(chatId: string): FirebaseFirestore.CollectionReference {
  return chatDoc(chatId).collection(COLLECTIONS.messages);
}

function readsCol(
  chatId: string,
  messageId: string,
): FirebaseFirestore.CollectionReference {
  return messagesCol(chatId).doc(messageId).collection(COLLECTIONS.reads);
}

function lastSeenCol(chatId: string): FirebaseFirestore.CollectionReference {
  return chatDoc(chatId).collection(COLLECTIONS.lastSeen);
}

function toIso(value: unknown): string {
  if (value instanceof admin.firestore.Timestamp) {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) return value.toISOString();
  return new Date().toISOString();
}

function mapMessage(
  chatId: string,
  snap: FirebaseFirestore.QueryDocumentSnapshot | FirebaseFirestore.DocumentSnapshot,
): Message {
  const data = snap.data() ?? {};
  return {
    id: snap.id,
    chatId,
    senderId: String(data.senderId ?? ""),
    text: String(data.text ?? ""),
    createdAt: toIso(data.createdAt),
    editedAt: data.editedAt ? toIso(data.editedAt) : null,
    deleted: Boolean(data.deleted),
  };
}

export async function sendMessage(
  chatId: string,
  body: SendMessageBody,
): Promise<Message> {
  await chatService.getChatById(chatId); // 404 if missing
  await chatService.assertUserIsMember(chatId, body.senderId);

  const now = admin.firestore.FieldValue.serverTimestamp();
  const docRef = await messagesCol(chatId).add({
    senderId: body.senderId,
    text: body.text,
    createdAt: now,
    editedAt: null,
    deleted: false,
  });

  const snap = await docRef.get();
  return mapMessage(chatId, snap);
}

export async function listMessages(
  chatId: string,
  opts: ListMessagesQuery,
): Promise<Message[]> {
  await chatService.getChatById(chatId);

  let q: FirebaseFirestore.Query = messagesCol(chatId).orderBy("createdAt", "desc");
  if (opts.before) {
    q = q.where("createdAt", "<", admin.firestore.Timestamp.fromDate(new Date(opts.before)));
  }
  q = q.limit(opts.limit);

  const snap = await q.get();
  // Return in ascending (chat-natural) order.
  return snap.docs.map((d) => mapMessage(chatId, d)).reverse();
}

export async function markMessageRead(
  chatId: string,
  messageId: string,
  body: MarkReadBody,
): Promise<ReadReceipt> {
  await chatService.getChatById(chatId);
  await chatService.assertUserIsMember(chatId, body.userId);

  const msgSnap = await messagesCol(chatId).doc(messageId).get();
  if (!msgSnap.exists) throw new NotFoundError(`Message ${messageId} not found`);

  const readAt = admin.firestore.FieldValue.serverTimestamp();
  await readsCol(chatId, messageId).doc(body.userId).set({ readAt }, { merge: true });

  const stored = await readsCol(chatId, messageId).doc(body.userId).get();
  return {
    messageId,
    userId: body.userId,
    readAt: toIso(stored.data()?.readAt),
  };
}

export async function updateLastSeen(
  chatId: string,
  body: LastSeenBody,
): Promise<LastSeen> {
  await chatService.getChatById(chatId);
  await chatService.assertUserIsMember(chatId, body.userId);

  const msgSnap = await messagesCol(chatId).doc(body.messageId).get();
  if (!msgSnap.exists) throw new NotFoundError(`Message ${body.messageId} not found`);

  await lastSeenCol(chatId)
    .doc(body.userId)
    .set(
      {
        messageId: body.messageId,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

  const stored = await lastSeenCol(chatId).doc(body.userId).get();
  const data = stored.data() ?? {};
  return {
    userId: body.userId,
    messageId: String(data.messageId ?? body.messageId),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function editMessage(
  chatId: string,
  messageId: string,
  body: EditMessageBody,
): Promise<Message> {
  await chatService.getChatById(chatId);
  const ref = messagesCol(chatId).doc(messageId);
  const snap = await ref.get();
  if (!snap.exists) throw new NotFoundError(`Message ${messageId} not found`);

  const data = snap.data() ?? {};
  if (data.deleted) throw new BadRequestError("Cannot edit a deleted message");
  if (data.senderId !== body.senderId) {
    throw new ForbiddenError("Only the sender can edit this message");
  }

  await ref.update({
    text: body.text,
    editedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  const updated = await ref.get();
  return mapMessage(chatId, updated);
}

export async function deleteMessage(
  chatId: string,
  messageId: string,
  body: DeleteMessageBody,
): Promise<Message> {
  await chatService.getChatById(chatId);
  const ref = messagesCol(chatId).doc(messageId);
  const snap = await ref.get();
  if (!snap.exists) throw new NotFoundError(`Message ${messageId} not found`);

  const data = snap.data() ?? {};
  if (data.senderId !== body.senderId) {
    throw new ForbiddenError("Only the sender can delete this message");
  }

  await ref.update({
    deleted: true,
    text: "",
    editedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  const updated = await ref.get();
  return mapMessage(chatId, updated);
}
