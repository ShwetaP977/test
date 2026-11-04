import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middleware/validate";
import * as controller from "./user.controller";
import { createUserBody, userIdParams } from "./user.schema";

const router = Router();

router.post("/", validate(createUserBody, "body"), asyncHandler(controller.createUser));
router.get("/", asyncHandler(controller.listUsers));
router.get(
  "/:userId/chats",
  validate(userIdParams, "params"),
  asyncHandler(controller.listUserChats),
);

export { router as userRouter };
