import { createApp } from "./app";
import { syncCategories } from "./features/category";
import { ensureUploadDir, scheduleMediaCleanup } from "./features/media";
import { syncTemplates } from "./features/template";
import { config } from "./shared/lib/config";
import { closeDatabase } from "./shared/lib/database";
import { logger, serializeError } from "./shared/lib/logger";

// Check the upload folder and bring the database in line with the code registries
// BEFORE accepting requests (docs/01-arsitektur.md §7). If this fails the API does not
// start, because the admin pages would miss data or uploads would fail.
try {
  await ensureUploadDir();
  await syncCategories();
  await syncTemplates();
} catch (error) {
  logger.error("Startup sync failed", serializeError(error));
  await closeDatabase().catch(() => undefined);
  process.exit(1);
}

const app = createApp();
const stopMediaCleanup = scheduleMediaCleanup();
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
  stopMediaCleanup();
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
