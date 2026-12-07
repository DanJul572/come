import { createApp } from "./app";
import { config } from "./shared/lib/config";
import { closeDatabase } from "./shared/lib/database";
import { logger, serializeError } from "./shared/lib/logger";

const app = createApp();
const server = app.listen(config.PORT, () => {
  logger.info("API started", { port: config.PORT, env: config.NODE_ENV });
});

/**
 * Graceful shutdown: on `docker stop` (SIGTERM) or Ctrl+C (SIGINT), stop accepting
 * new connections, let in-flight requests finish, then close the database pool.
 * If that takes more than 10 s, exit anyway so the container does not hang.
 */
function shutdown(signal: string): void {
  logger.info("Shutting down", { signal });
  setTimeout(() => process.exit(1), 10_000).unref();
  server.close(() => {
    closeDatabase()
      .then(() => process.exit(0))
      .catch((error: unknown) => {
        logger.error("Failed to close database", serializeError(error));
        process.exit(1);
      });
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
