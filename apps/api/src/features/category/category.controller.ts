import type { ApiSuccessBody, CategoryDetail, CategorySummary } from "@come/shared";
import type { Request, Response } from "express";
import { getCurrentAdmin } from "../auth";
import { updateCategoryWaMessageSchema } from "./category.schema";
import { categoryService } from "./category.service";

type CodeParams = { code: string };

/** HTTP <-> service only. Endpoint list: docs/features/02-kategori-section.md §8. */
export const categoryController = {
  async list(_req: Request, res: Response<ApiSuccessBody<CategorySummary[]>>) {
    res.json({ data: await categoryService.list() });
  },

  async detail(req: Request<CodeParams>, res: Response<ApiSuccessBody<CategoryDetail>>) {
    res.json({ data: await categoryService.getDetail(req.params.code) });
  },

  async updateWaMessage(req: Request<CodeParams>, res: Response<ApiSuccessBody<CategoryDetail>>) {
    const input = updateCategoryWaMessageSchema.parse(req.body);
    const detail = await categoryService.updateWaMessage(req.params.code, input, getCurrentAdmin(res).id);
    res.json({ data: detail });
  },
};
