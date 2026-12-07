/**
 * Deactivates an admin and logs them out of every device (developer only).
 *
 *   pnpm --filter @come/api admin:deactivate --email budi@example.com
 *   pnpm --filter @come/api admin:deactivate --email budi@example.com --yes
 *
 * Accounts are deactivated, not deleted, so future records that point to the admin
 * (created_by, updated_by) stay valid.
 */
import { parseArgs } from "node:util";
import { authService } from "../features/auth";
import { ask } from "./lib/prompt";
import { runCli } from "./lib/runCli";

const { values } = parseArgs({
  options: { email: { type: "string" }, yes: { type: "boolean", default: false } },
});

await runCli(async () => {
  const email = values.email ?? (await ask("Email admin yang dinonaktifkan: "));

  if (!values.yes) {
    const answer = await ask(`Nonaktifkan ${email}? Admin ini akan langsung keluar dari semua perangkat. (y/N) `);
    if (answer.toLowerCase() !== "y") {
      console.log("Dibatalkan.");
      return;
    }
  }

  const admin = await authService.deactivateAdmin(email);
  console.log(`✓ Admin dinonaktifkan: ${admin.name} <${admin.email}>`);
});
