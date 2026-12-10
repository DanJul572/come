import { collectMediaIds } from "@come/shared";
import { logger, serializeError } from "../../shared/lib/logger";
import { filePathsOf, mediaRepository, type MediaFiles } from "./media.repository";
import { deleteUploads, listUploads } from "./media.storage";

/**
 * Orphan cleanup (docs/features/05-media.md rules 14–16). Runs inside the API process
 * (scheduleMediaCleanup) and manually with `pnpm --filter @come/api media:cleanup`.
 */

const HOUR_MS = 60 * 60 * 1000;
/** Only things older than this are removed: an upload has a day to be saved in content. */
export const ORPHAN_MIN_AGE_MS = 24 * HOUR_MS;
const FIRST_RUN_DELAY_MS = 5 * 60 * 1000;
const INTERVAL_MS = 24 * HOUR_MS;

export interface CleanupResult {
  deletedMedia: number;
  deletedFiles: number;
  failedFiles: string[];
}

/**
 * Media ids still in use among `candidates` (rule 14): images in content and payment
 * proofs (fitur 12 rule 7). Both can only reference media of their OWN invitation (rule 12,
 * fitur 12 rule 6), so only the candidates' invitations need to be read.
 */
async function findReferencedIds(candidates: MediaFiles[]): Promise<Set<string>> {
  const invitationIds = [...new Set(candidates.map((media) => media.invitationId))];
  const [invitations, proofIds] = await Promise.all([
    mediaRepository.findInvitationContents(invitationIds),
    mediaRepository.findProofIds(invitationIds),
  ]);
  return new Set([...invitations.flatMap((invitation) => collectMediaIds(invitation.content)), ...proofIds]);
}

export async function cleanupOrphanMedia(now = new Date()): Promise<CleanupResult> {
  const cutoff = new Date(now.getTime() - ORPHAN_MIN_AGE_MS);

  // 1. Rows (and their files) no longer referenced by any content.
  const candidates = await mediaRepository.findCreatedBefore(cutoff);
  const referenced = await findReferencedIds(candidates);
  const orphans = candidates.filter((media) => !referenced.has(media.id));
  const deletedMedia = orphans.length > 0 ? await mediaRepository.deleteMany(orphans.map((media) => media.id)) : 0;
  const orphanFiles = filePathsOf(orphans);

  // 2. Files without a row: left over by a failed delete or an interrupted upload.
  const known = await mediaRepository.findAllPaths();
  const handled = new Set(orphanFiles);
  const strayFiles = (await listUploads())
    .filter((file) => !known.has(file.relativePath) && !handled.has(file.relativePath) && file.modifiedAt < cutoff)
    .map((file) => file.relativePath);

  const files = [...orphanFiles, ...strayFiles];
  const { failed } = await deleteUploads(files);
  return { deletedMedia, deletedFiles: files.length - failed.length, failedFiles: failed };
}

async function runAndLog(): Promise<void> {
  try {
    const result = await cleanupOrphanMedia();
    const log = result.failedFiles.length > 0 ? logger.warn : logger.info;
    log("Media cleanup finished", { ...result });
  } catch (error) {
    logger.error("Media cleanup failed", serializeError(error));
  }
}

/**
 * Rule 15: 5 minutes after start, then every 24 hours. The timers are unref'd so they
 * never keep the process alive; the returned function stops them on shutdown.
 */
export function scheduleMediaCleanup(): () => void {
  let interval: NodeJS.Timeout | undefined;
  const first = setTimeout(() => {
    void runAndLog();
    interval = setInterval(() => void runAndLog(), INTERVAL_MS);
    interval.unref();
  }, FIRST_RUN_DELAY_MS);
  first.unref();
  return () => {
    clearTimeout(first);
    if (interval) clearInterval(interval);
  };
}
