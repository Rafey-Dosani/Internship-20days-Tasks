import pg from "pg";
import { logSafeError } from "../utils/safeLogger.js";

const { Pool } = pg;

export function createDatabasePool(config) {
  const pool = new Pool(config);
  pool.on("error", (error) =>
    logSafeError("Unexpected PostgreSQL pool error", error),
  );

  return pool;
}
