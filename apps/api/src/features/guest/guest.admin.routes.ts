import { GUEST_IMPORT_FILE_REQUIRED_MESSAGE, GUEST_IMPORT_MAX_BYTES, GUEST_IMPORT_TOO_LARGE_MESSAGE } from "@come/shared";
import { Router, type RequestHandler } from "express";
import multer from "multer";
import { AppError } from "../../shared/errors/AppError";
import { guestController } from "./guest.controller";

/** The CSV stays in memory: at most 1 MB (rule 9). Exactly one file, in the field "file". */
const parseCsvUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: GUEST_IMPORT_MAX_BYTES, files: 1, fields: 0, parts: 1 },
}).single("file");

/** multer's own errors become the API's error format. */
export const uploadCsv: RequestHandler = (req, res, next) => {
  parseCsvUpload(req, res, (error: unknown) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return next(new AppError(413, "PAYLOAD_TOO_LARGE", GUEST_IMPORT_TOO_LARGE_MESSAGE));
      }
      return next(AppError.invalidField("file", GUEST_IMPORT_FILE_REQUIRED_MESSAGE));
    }
    if (error instanceof Error && /multipart|boundary|unexpected end|malformed/i.test(error.message)) {
      return next(AppError.invalidField("file", "Data upload tidak valid"));
    }
    next(error);
  });
};

/**
 * Mounted at /api/admin/invitations/:id/guests (requireAdmin runs before, see app.ts).
 * mergeParams: the invitation id comes from the mount path.
 */
export function createGuestAdminRouter(): Router {
  const router = Router({ mergeParams: true });
  router.get("/", guestController.list);
  router.post("/", guestController.create);
  // Fixed paths before "/:guestId".
  router.get("/import-template.csv", guestController.importTemplate);
  router.post("/import", uploadCsv, guestController.importCsv);
  router.post("/bulk-delete", guestController.bulkDelete);
  router.put("/:guestId", guestController.update);
  router.delete("/:guestId", guestController.remove);
  return router;
}
