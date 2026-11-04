import express, { Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { logger } from "./utils/logger";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { userRouter } from "./modules/user/user.routes";
import { chatRouter } from "./modules/chat/chat.routes";
import { messageRouter } from "./modules/message/message.routes";

export function buildApp(): Express {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "1mb" }));
  app.use(pinoHttp({ logger }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.use("/user", userRouter);
  app.use("/chat", chatRouter);
  app.use("/chat/:chatId", messageRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
