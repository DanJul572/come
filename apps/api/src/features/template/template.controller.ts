import type { ApiSuccessBody, TemplateSummary } from "@come/shared";
import type { Request, Response } from "express";
import { listTemplatesQuerySchema, updateTemplateSchema } from "./template.schema";
import { templateService } from "./template.service";

type SlugParams = { slug: string };

/** HTTP <-> service only. Endpoint list: docs/features/03-template.md §7. */
export const templateController = {
  async list(req: Request, res: Response<ApiSuccessBody<TemplateSummary[]>>) {
    const query = listTemplatesQuerySchema.parse(req.query);
    res.json({ data: await templateService.list(query) });
  },

  async update(req: Request<SlugParams>, res: Response<ApiSuccessBody<TemplateSummary>>) {
    const input = updateTemplateSchema.parse(req.body);
    res.json({ data: await templateService.update(req.params.slug, input) });
  },
};
