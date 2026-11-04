export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  createdAt: string; // ISO timestamp
  editedAt: string | null;
  deleted: boolean;
}

export interface ReadReceipt {
  messageId: string;
  userId: string;
  readAt: string;
}

export interface LastSeen {
  userId: string;
  messageId: string;
  updatedAt: string;
}
