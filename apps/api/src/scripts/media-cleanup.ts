/**
 * Runs the orphan media cleanup now (docs/features/05-media.md rule 15). The API also
 * runs it by itself every 24 hours; this is for running it by hand.
 *
 *   pnpm --filter @come/api media:cleanup
 *   docker compose exec api node dist/scripts/media-cleanup.js
 */
import { cleanupOrphanMedia, ensureUploadDir } from "../features/media";
import { runCli } from "./lib/runCli";

await runCli(async () => {
  await ensureUploadDir();
  const result = await cleanupOrphanMedia();
  console.log(`✓ Media yatim dihapus: ${result.deletedMedia} · file dihapus: ${result.deletedFiles}`);
  for (const file of result.failedFiles) console.error(`✗ Gagal menghapus file: ${file}`);
  if (result.failedFiles.length > 0) process.exitCode = 1;
});
