import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middleware/validate";
import * as controller from "./message.controller";
import {
  deleteMessageBody,
  editMessageBody,
  editMessageParams,
  lastSeenBody,
  lastSeenParams,
  listMessagesParams,
  listMessagesQuery,
  markReadBody,
  markReadParams,
  sendMessageBody,
  sendMessageParams,
} from "./message.schema";

// Mounted at /chat/:chatId
const router = Router({ mergeParams: true });

router.post(
  "/message/send",
  validate(sendMessageParams, "params"),
  validate(sendMessageBody, "body"),
  asyncHandler(controller.sendMessage),
);

router.get(
  "/messages",
  validate(listMessagesParams, "params"),
  validate(listMessagesQuery, "query"),
  asyncHandler(controller.listMessages),
);

router.post(
  "/message/:messageId/read",
  validate(markReadParams, "params"),
  validate(markReadBody, "body"),
  asyncHandler(controller.markRead),
);

router.post(
  "/lastseen",
  validate(lastSeenParams, "params"),
  validate(lastSeenBody, "body"),
  asyncHandler(controller.updateLastSeen),
);

router.patch(
  "/message/:messageId",
  validate(editMessageParams, "params"),
  validate(editMessageBody, "body"),
  asyncHandler(controller.editMessage),
);

router.delete(
  "/message/:messageId",
  validate(editMessageParams, "params"),
  validate(deleteMessageBody, "body"),
  asyncHandler(controller.deleteMessage),
);

export { router as messageRouter };
