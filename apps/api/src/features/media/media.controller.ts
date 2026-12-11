import { MEDIA_FILE_REQUIRED_MESSAGE, type ApiSuccessBody, type MediaUpload } from "@come/shared";
import type { Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../../shared/errors/AppError";
import { getPortalContext } from "../../shared/lib/portal-context";
import { getCurrentAdmin } from "../auth";
import { mediaService } from "./media.service";

/** The text fields of the multipart form (multer puts them in req.body). */
const uploadFieldsSchema = z.object({
  invitationId: z.uuid({ error: "Undangan tidak valid" }),
  og: z.enum(["true", "false"], { error: "Nilai og harus true atau false" }).default("false"),
});

/** HTTP <-> service only. Endpoint list: docs/features/05-media.md §7. */
export const mediaController = {
  async upload(req: Request, res: Response<ApiSuccessBody<MediaUpload>>) {
    if (!req.file) throw AppError.invalidField("file", MEDIA_FILE_REQUIRED_MESSAGE);
    const fields = uploadFieldsSchema.parse(req.body ?? {});
    const data = await mediaService.upload({
      file: req.file.buffer,
      invitationId: fields.invitationId,
      og: fields.og === "true",
      uploader: { kind: "admin", adminId: getCurrentAdmin(res).id },
    });
    res.status(201).json({ data });
  },

  /**
   * POST /api/portal/:token/media (docs/features/15-konten-customer.md rule 6): always for
   * the portal's own invitation; an invitationId in the form is ignored.
   */
  async uploadPortal(req: Request, res: Response<ApiSuccessBody<MediaUpload>>) {
    if (!req.file) throw AppError.invalidField("file", MEDIA_FILE_REQUIRED_MESSAGE);
    const { og } = portalUploadFieldsSchema.parse(req.body ?? {});
    const data = await mediaService.upload({
      file: req.file.buffer,
      invitationId: getPortalContext(res).invitationId,
      og: og === "true",
      uploader: { kind: "customer" },
    });
    res.status(201).json({ data });
  },
};

const portalUploadFieldsSchema = uploadFieldsSchema.pick({ og: true });
