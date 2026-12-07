/**
 * Creates an admin account (developer only).
 *
 *   pnpm --filter @come/api admin:create
 *   pnpm --filter @come/api admin:create --name "Budi" --email budi@example.com
 *
 * The password is NEVER taken from a command-line flag: flags end up in shell
 * history and are visible to other users in `ps`. It is typed hidden, or, for
 * automation (e.g. first deploy), read from the ADMIN_PASSWORD environment variable.
 */
import { parseArgs } from "node:util";
import { authService } from "../features/auth";
import { ask, askHidden } from "./lib/prompt";
import { runCli } from "./lib/runCli";

const { values } = parseArgs({
  options: { name: { type: "string" }, email: { type: "string" } },
});

await runCli(async () => {
  const name = values.name ?? (await ask("Nama: "));
  const email = values.email ?? (await ask("Email: "));

  let password = process.env["ADMIN_PASSWORD"];
  if (password === undefined) {
    password = await askHidden("Password (min. 8 karakter): ");
    const confirmation = await askHidden("Ulangi password: ");
    if (password !== confirmation) throw new Error("Konfirmasi password tidak sama");
  }

  const admin = await authService.createAdmin({ name, email, password });
  console.log(`✓ Admin dibuat: ${admin.name} <${admin.email}> (id ${admin.id})`);
});
