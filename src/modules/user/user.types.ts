export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

export interface UserChatSummary {
  chatId: string;
  type: "direct" | "group";
  name: string | null;
  createdAt: Date;
  memberIds: string[];
}
