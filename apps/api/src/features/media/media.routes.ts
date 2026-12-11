import { MEDIA_FILE_REQUIRED_MESSAGE, MEDIA_FILE_TOO_LARGE_MESSAGE, MEDIA_MAX_FILE_BYTES } from "@come/shared";
import { Router, type RequestHandler } from "express";
import multer from "multer";
import { AppError } from "../../shared/errors/AppError";
import { mediaController } from "./media.controller";
import { createPortalUploadRateLimiter, createUploadRateLimiter } from "./media.rateLimit";

/**
 * multer keeps the file in memory: it is at most 5 MB and sharp reads it from a Buffer,
 * so nothing unprocessed ever lands on disk. Exactly one file, in the field "file".
 */
const parseUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MEDIA_MAX_FILE_BYTES, files: 1, fields: 5, fieldSize: 1024, parts: 6 },
}).single("file");

/** multer's own errors become the API's error format (§7). */
export const uploadFile: RequestHandler = (req, res, next) => {
  parseUpload(req, res, (error: unknown) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return next(new AppError(413, "PAYLOAD_TOO_LARGE", MEDIA_FILE_TOO_LARGE_MESSAGE));
      }
      if (error.code === "LIMIT_UNEXPECTED_FILE" || error.code === "LIMIT_FILE_COUNT") {
        return next(AppError.invalidField("file", "Kirim tepat satu file di field \"file\""));
      }
      return next(AppError.invalidField("file", "Data upload tidak valid"));
    }
    // Broken multipart body (e.g. the connection dropped): the client's fault, not a bug.
    if (error instanceof Error && /multipart|boundary|unexpected end|malformed/i.test(error.message)) {
      return next(AppError.invalidField("file", "Data upload tidak valid"));
    }
    next(error);
  });
};

/** Mounted at /api/admin/media (requireAdmin runs before, see app.ts). */
export function createMediaRouter(): Router {
  const router = Router();
  // Rate limit BEFORE parsing, so a rejected request costs no upload processing.
  router.post("/", createUploadRateLimiter(), uploadFile, mediaController.upload);
  return router;
}

/**
 * Mounted at /api/portal/:token/media, behind requirePortal (see app.ts): the customer's
 * uploads (docs/features/15-konten-customer.md rule 6).
 */
export function createMediaPortalRouter(): Router {
  const router = Router({ mergeParams: true });
  router.post("/", createPortalUploadRateLimiter(), uploadFile, mediaController.uploadPortal);
  return router;
}
