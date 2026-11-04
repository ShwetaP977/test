import fs from "node:fs/promises";
import path from "node:path";
import { pool } from "../config/db";
import { logger } from "../utils/logger";

async function migrate(): Promise<void> {
  const schemaPath = path.join(__dirname, "schema.sql");
  const sql = await fs.readFile(schemaPath, "utf8");

  logger.info("Running schema migration...");
  await pool.query(sql);
  logger.info("Schema migration completed.");
}

migrate()
  .then(() => pool.end())
  .catch((err) => {
    logger.error({ err }, "Migration failed");
    pool.end().finally(() => process.exit(1));
  });
