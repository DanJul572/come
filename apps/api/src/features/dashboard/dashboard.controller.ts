import type { ApiSuccessBody, DashboardSummary } from "@come/shared";
import type { Request, Response } from "express";
import { dashboardService } from "./dashboard.service";

/** HTTP <-> service only. Endpoint: docs/features/13-dashboard-admin.md §7. */
export const dashboardController = {
  async summary(_req: Request, res: Response<ApiSuccessBody<DashboardSummary>>) {
    res.json({ data: await dashboardService.summary() });
  },
};
