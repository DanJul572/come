import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseEnv } from "node:util";
import { defineConfig } from "vitest/config";

/**
 * Tests run against a REAL PostgreSQL database (come_test), never the development
 * one. Mocking Prisma would not catch wrong SQL, missing migrations or session
 * store problems, which are exactly the bugs auth code tends to have.
 */
export const TEST_DATABASE_URL =
  process.env["TEST_DATABASE_URL"] ??
  testDatabaseUrlFromEnvFile() ??
  "postgresql://come:come@localhost:5433/come_test";

/** Only TEST_DATABASE_URL is taken from apps/api/.env; the rest of that file is for development. */
function testDatabaseUrlFromEnvFile(): string | undefined {
  const file = path.join(import.meta.dirname, ".env");
  if (!fs.existsSync(file)) return undefined;
  return parseEnv(fs.readFileSync(file, "utf8"))["TEST_DATABASE_URL"];
}

/** Uploaded images of the tests; emptied by global-setup before and after the run. */
export const TEST_UPLOAD_DIR = path.join(os.tmpdir(), "come-api-test-uploads");

export default defineConfig({
  test: {
    environment: "node",
    globalSetup: ["./test/global-setup.ts"],
    // Test files share one database, so they run one after another, not in parallel.
    fileParallelism: false,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: TEST_DATABASE_URL,
      SESSION_SECRET: "test-session-secret-at-least-32-characters-long",
      APP_KEY: "test-app-key-for-pin-encryption-at-least-32-chars",
      APP_URL: "http://localhost:3000",
      TRUST_PROXY: "0",
      // Lowest allowed bcrypt cost: hashing takes ~1 ms instead of ~250 ms.
      BCRYPT_COST: "4",
      UPLOAD_DIR: TEST_UPLOAD_DIR,
      SERVE_UPLOADS: "true",
    },
  },
});
