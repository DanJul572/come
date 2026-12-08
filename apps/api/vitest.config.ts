import { defineConfig } from "vitest/config";

/**
 * Tests run against a REAL PostgreSQL database (come_test), never the development
 * one. Mocking Prisma would not catch wrong SQL, missing migrations or session
 * store problems, which are exactly the bugs auth code tends to have.
 */
export const TEST_DATABASE_URL =
  process.env["TEST_DATABASE_URL"] ?? "postgresql://come:come@localhost:5433/come_test";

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
    },
  },
});
