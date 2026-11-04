import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middleware/validate";
import * as controller from "./chat.controller";
import { chatIdParams, createChatBody, createGroupChatBody } from "./chat.schema";

const router = Router();

router.post("/create", validate(createChatBody, "body"), asyncHandler(controller.createOrGetChat));
router.post(
  "/group",
  validate(createGroupChatBody, "body"),
  asyncHandler(controller.createGroupChat),
);
router.get("/:chatId", validate(chatIdParams, "params"), asyncHandler(controller.getChat));

export { router as chatRouter };
