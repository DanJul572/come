import type { CategoryDetail, CategorySummary, UpdateCategoryWaMessageInput } from "@come/shared";
import { apiRequest } from "@/shared/lib/http";

/** One function per category endpoint (docs/features/02-kategori-section.md §8). No React here. */
export const categoryApi = {
  list: () => apiRequest<CategorySummary[]>("/admin/categories"),
  get: (code: string) => apiRequest<CategoryDetail>(`/admin/categories/${encodeURIComponent(code)}`),
  updateWaMessage: (code: string, input: UpdateCategoryWaMessageInput) =>
    apiRequest<CategoryDetail>(`/admin/categories/${encodeURIComponent(code)}/wa-message`, {
      method: "PUT",
      body: input,
    }),
};
