import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import { TEST_DATABASE_URL, TEST_UPLOAD_DIR } from "../vitest.config";

/**
 * Runs once before all test files: brings the test database to the latest migration and
 * starts with an empty upload folder. The returned function runs after all tests.
 */
export default function setup(): () => void {
  execSync("pnpm exec prisma migrate deploy", {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
  });
  rmSync(TEST_UPLOAD_DIR, { recursive: true, force: true });
  return () => rmSync(TEST_UPLOAD_DIR, { recursive: true, force: true });
}
