import type { DashboardSummary } from "@come/shared";
import { apiRequest } from "@/shared/lib/http";

/** One function per dashboard endpoint (docs/features/13-dashboard-admin.md §7). No React here. */
export const dashboardApi = {
  summary: () => apiRequest<DashboardSummary>("/admin/dashboard/summary"),
};
