import admin from "firebase-admin";
import { env } from "./env";
import { logger } from "../utils/logger";

function buildCredential(): admin.credential.Credential {
  if (env.firebase.serviceAccountJson) {
    const parsed = JSON.parse(env.firebase.serviceAccountJson) as admin.ServiceAccount;
    return admin.credential.cert(parsed);
  }
  if (env.firebase.credentialsPath) {
    return admin.credential.applicationDefault();
  }
  throw new Error(
    "Firebase credentials not configured. Set GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_SERVICE_ACCOUNT_JSON.",
  );
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: buildCredential(),
    projectId: env.firebase.projectId,
  });
  logger.info("Firebase admin initialized");
}

export const firestore = admin.firestore();
export { admin };

// Firestore collection layout:
//
// chats/{chatId}/messages/{messageId}
//   { senderId, text, createdAt, editedAt?, deleted?: boolean }
//
// chats/{chatId}/messages/{messageId}/reads/{userId}
//   { readAt }
//
// chats/{chatId}/lastSeen/{userId}
//   { messageId, updatedAt }
export const COLLECTIONS = {
  chats: "chats",
  messages: "messages",
  reads: "reads",
  lastSeen: "lastSeen",
} as const;
