import { buildApp } from "./app";
import { env } from "./config/env";
import { logger } from "./utils/logger";
// Eagerly initialize Firebase so credential errors surface at boot, not first request.
import "./config/firebase";

const app = buildApp();

const server = app.listen(env.port, () => {
  logger.info({ port: env.port, env: env.nodeEnv }, "Server started");
});

function shutdown(signal: string): void {
  logger.info({ signal }, "Shutting down");
  server.close(() => process.exit(0));
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
