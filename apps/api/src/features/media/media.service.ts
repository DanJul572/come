import { randomUUID } from "node:crypto";
import {
  MEDIA_NOT_FOUND_MESSAGE,
  PORTAL_MEDIA_QUOTA,
  PORTAL_MEDIA_QUOTA_MESSAGE,
  PORTAL_READ_ONLY_MESSAGE,
  collectImages,
  getPortalAccessLevel,
  rewriteImageUrls,
  type ApiErrorDetail,
  type Image,
  type MediaUpload,
} from "@come/shared";
import { AppError } from "../../shared/errors/AppError";
import { logger } from "../../shared/lib/logger";
import { processImage } from "./media.image";
import { filePathsOf, isMissingInvitation, mediaRepository } from "./media.repository";
import { deleteUploads, monthFolder, uploadUrl, writeUpload } from "./media.storage";

/** Business rules of uploaded images: docs/features/05-media.md §5. */

/** Who uploads: an admin, or the customer through the portal (docs/features/15-konten-customer.md rule 6). */
export type Uploader = { kind: "admin"; adminId: string } | { kind: "customer" };

export interface UploadInput {
  file: Buffer;
  invitationId: string;
  og: boolean;
  uploader: Uploader;
}

function invitationNotFound(): AppError {
  return AppError.notFound("Undangan tidak ditemukan");
}

/**
 * Fitur 15 rules 2 and 6: only while the customer may change the invitation, and at most
 * PORTAL_MEDIA_QUOTA images per invitation (orphans included, so the portal cannot be used
 * as free hosting). The count is not locked: two parallel uploads may pass 100 by one.
 */
async function assertCustomerMayUpload(invitationId: string): Promise<void> {
  const invitation = await mediaRepository.findInvitationStatus(invitationId);
  if (!invitation || invitation.isDemo) throw invitationNotFound();
  const access = getPortalAccessLevel(invitation);
  if (access === "closed") throw AppError.portalClosed();
  if (access === "read") throw AppError.forbidden(PORTAL_READ_ONLY_MESSAGE);
  if ((await mediaRepository.countOfInvitation(invitationId)) >= PORTAL_MEDIA_QUOTA) {
    throw AppError.invalidField("file", PORTAL_MEDIA_QUOTA_MESSAGE);
  }
}

export const mediaService = {
  /** §4: process with sharp, write the files, then insert the row (rules 1–8). */
  async upload(input: UploadInput): Promise<MediaUpload> {
    // Checked first: no point in processing an image for an invitation that does not exist.
    if (input.uploader.kind === "customer") await assertCustomerMayUpload(input.invitationId);
    else if (!(await mediaRepository.invitationExists(input.invitationId))) throw invitationNotFound();

    const image = await processImage(input.file, { og: input.og });

    // A random v4 UUID (not the time-ordered v7 of other tables): it is also the file
    // name, and the URL must not be guessable (rule 11).
    const id = randomUUID();
    const folder = monthFolder(new Date());
    const path = `${folder}/${id}.webp`;
    const ogPath = image.og ? `${folder}/${id}-og.jpg` : null;

    const written: string[] = [];
    try {
      await writeUpload(path, image.webp);
      written.push(path);
      if (ogPath && image.og) {
        await writeUpload(ogPath, image.og);
        written.push(ogPath);
      }
      await mediaRepository.create({
        id,
        invitationId: input.invitationId,
        path,
        ogPath,
        width: image.width,
        height: image.height,
        sizeBytes: image.webp.length,
        uploadedById: input.uploader.kind === "admin" ? input.uploader.adminId : null,
        uploadedVia: input.uploader.kind === "admin" ? "ADMIN" : "PORTAL",
      });
    } catch (error) {
      // Rule 8: no row → no files.
      await deleteUploads(written);
      if (isMissingInvitation(error)) throw invitationNotFound(); // deleted in the meantime
      throw error;
    }

    return {
      id,
      url: uploadUrl(path),
      ogUrl: ogPath ? uploadUrl(ogPath) : null,
      width: image.width,
      height: image.height,
    };
  },

  /**
   * Rule 12, called when content is saved (after it passed validation): every image must
   * be a media row of THIS invitation. Returns the content with each url rewritten from
   * the database, so a stored url always matches its mediaId.
   */
  async resolveContentImages<T>(invitationId: string, content: T): Promise<T> {
    const images = collectImages(content);
    if (images.length === 0) return content;

    const rows = await mediaRepository.findByIds([...new Set(images.map(({ image }) => image.mediaId))]);
    const own = new Map(rows.filter((row) => row.invitationId === invitationId).map((row) => [row.id, row]));

    const details: ApiErrorDetail[] = images
      .filter(({ image }) => !own.has(image.mediaId))
      .map(({ path, section }) => ({ path, section, message: MEDIA_NOT_FOUND_MESSAGE }));
    if (details.length > 0) throw new AppError(422, "VALIDATION_ERROR", "Konten tidak valid", details);

    return rewriteImageUrls(content, (mediaId) => uploadUrl(own.get(mediaId)!.path));
  },

  /**
   * URL of the 1200×630 JPEG made for the cover photo (rule 6), for the link preview of
   * the invitation page (fitur 07 rule 4). null when the image is not this invitation's
   * or has no such version; the page then uses the template's default image.
   */
  async ogUrlOf(invitationId: string, mediaId: string): Promise<string | null> {
    const row = await mediaRepository.findOgPath(invitationId, mediaId);
    return row?.ogPath ? uploadUrl(row.ogPath) : null;
  },

  /**
   * One image of THIS invitation as `{ mediaId, url }`, or null if it does not exist or
   * belongs to another invitation (fitur 12 rule 6: the proof of a payment).
   */
  async findOwnImage(invitationId: string, mediaId: string): Promise<Image | null> {
    const [row] = await mediaRepository.findByIds([mediaId]);
    return row && row.invitationId === invitationId ? { mediaId: row.id, url: uploadUrl(row.path) } : null;
  },

  /** Public URL of a stored file path, e.g. 2026/12/<id>.webp → /uploads/2026/12/<id>.webp. */
  urlOf(path: string): string {
    return uploadUrl(path);
  },

  /** Read BEFORE an invitation is deleted: its rows are gone afterwards (cascade). */
  async filesOfInvitation(invitationId: string): Promise<string[]> {
    return filePathsOf(await mediaRepository.findByInvitation(invitationId));
  },

  /**
   * Rule 17: after the invitation is deleted. A file that cannot be deleted is only
   * logged; the daily cleanup removes it later (files without a row).
   */
  async deleteFiles(paths: string[], context: Record<string, unknown> = {}): Promise<void> {
    const { failed } = await deleteUploads(paths);
    if (failed.length > 0) logger.warn("Some media files could not be deleted", { ...context, failed });
  },
};
