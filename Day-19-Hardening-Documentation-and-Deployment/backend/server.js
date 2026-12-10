import { pathToFileURL } from "node:url";
import { createApp } from "./app.js";
import { getDatabaseConfig, getHttpConfig, EnvironmentConfigurationError } from "./config/environment.js";
import { createDatabasePool } from "./config/database.js";
import { logSafeError } from "./utils/safeLogger.js";

export async function startServer({ env = process.env } = {}) {
  const databaseConfig = getDatabaseConfig(env);
  const { port } = getHttpConfig(env);
  const pool = createDatabasePool(databaseConfig);

  try {
    await pool.query("SELECT 1");
  } catch (error) {
    try {
      await pool.end();
    } catch (poolError) {
      logSafeError("Failed to close PostgreSQL pool after startup failure", poolError);
    }
    throw error;
  }

  const app = createApp({ databasePool: pool, env });
  const server = app.listen(port, () => {
    console.log(`Product API is running on port ${port}`);
  });

  server.once("error", async (error) => {
    logSafeError("HTTP server error", error);
    process.exitCode = 1;
    try {
      await pool.end();
    } catch (poolError) {
      logSafeError("Failed to close PostgreSQL pool after server error", poolError);
    }
  });

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received; closing the server.`);
    server.close(async (error) => {
      if (error) {
        logSafeError("Failed to close HTTP server", error);
        process.exitCode = 1;
      }

      try {
        await pool.end();
      } catch (poolError) {
        logSafeError("Failed to close PostgreSQL pool", poolError);
        process.exitCode = 1;
      }
    });
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));

  return server;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  startServer().catch((error) => {
    if (error instanceof EnvironmentConfigurationError) {
      console.error(error.message);
    } else {
      logSafeError("Product API startup failed", error);
      console.error(
        "Product API startup failed. Verify PostgreSQL availability and configured DB_* variables.",
      );
    }

    process.exitCode = 1;
  });
}
