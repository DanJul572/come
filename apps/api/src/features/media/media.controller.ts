import { MEDIA_FILE_REQUIRED_MESSAGE, type ApiSuccessBody, type MediaUpload } from "@come/shared";
import type { Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../../shared/errors/AppError";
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
      adminId: getCurrentAdmin(res).id,
    });
    res.status(201).json({ data });
  },
};
