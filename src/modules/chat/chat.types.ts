export interface Chat {
  id: string;
  type: "direct" | "group";
  name: string | null;
  createdBy: string | null;
  createdAt: Date;
  memberIds: string[];
}
