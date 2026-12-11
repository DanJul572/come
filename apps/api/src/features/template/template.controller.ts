import type { ApiSuccessBody, CatalogResponse, TemplateSummary } from "@come/shared";
import type { Request, Response } from "express";
import { config } from "../../shared/lib/config";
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

  /** GET /api/public/templates (docs/features/14-landing-katalog.md §7). */
  async catalog(_req: Request, res: Response<ApiSuccessBody<CatalogResponse>>) {
    // Fitur 16: "Pesan" opens the online checkout only when a payment gateway is set up.
    res.json({ data: { items: await templateService.catalog(), onlineOrder: config.paymentGateway !== null } });
  },
};
