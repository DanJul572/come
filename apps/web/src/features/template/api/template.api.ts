import type { TemplateSummary, UpdateTemplateInput } from "@come/shared";
import { apiRequest } from "@/shared/lib/http";

export interface TemplateListFilter {
  category?: string;
  active?: boolean;
}

/** One function per template endpoint (docs/features/03-template.md §7). No React here. */
export const templateApi = {
  list: (filter: TemplateListFilter = {}) => {
    const params = new URLSearchParams();
    if (filter.category) params.set("category", filter.category);
    if (filter.active !== undefined) params.set("active", String(filter.active));
    const query = params.size > 0 ? `?${params}` : "";
    return apiRequest<TemplateSummary[]>(`/admin/templates${query}`);
  },
  update: (slug: string, input: UpdateTemplateInput) =>
    apiRequest<TemplateSummary>(`/admin/templates/${encodeURIComponent(slug)}`, { method: "PUT", body: input }),
};
