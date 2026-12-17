import type { WishItem, WishListPage, WishSummary, WishVisibilityFilter } from "@come/shared";
import { apiRequest } from "@/shared/lib/http";

/**
 * Who manages the wishes: the admin dashboard, or the customer portal. Both have the same
 * endpoints under a different prefix (docs/features/17-ucapan.md §7).
 */
export type WishScope = { kind: "admin"; invitationId: string } | { kind: "portal"; token: string };

export interface WishListParams {
  q?: string;
  visibility?: WishVisibilityFilter;
  page: number;
  pageSize: number;
}

export function wishBasePath(scope: WishScope): string {
  return scope.kind === "admin"
    ? `/admin/invitations/${encodeURIComponent(scope.invitationId)}/wishes`
    : `/portal/${encodeURIComponent(scope.token)}/wishes`;
}

function listQuery({ q, visibility, page, pageSize }: WishListParams): string {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (q) params.set("q", q);
  if (visibility && visibility !== "all") params.set("visibility", visibility);
  return `?${params}`;
}

/** One function per wish endpoint. No React here. */
export const wishApi = {
  list: (scope: WishScope, params: WishListParams) =>
    apiRequest<WishListPage>(`${wishBasePath(scope)}${listQuery(params)}`),
  summary: (scope: WishScope) => apiRequest<WishSummary>(`${wishBasePath(scope)}/summary`),
  setHidden: (scope: WishScope, id: string, isHidden: boolean) =>
    apiRequest<WishItem>(`${wishBasePath(scope)}/${encodeURIComponent(id)}`, { method: "PATCH", body: { isHidden } }),
  remove: (scope: WishScope, id: string) =>
    apiRequest<void>(`${wishBasePath(scope)}/${encodeURIComponent(id)}`, { method: "DELETE" }),
  /** For a plain download link (the browser sends the session cookie). */
  exportUrl: (scope: WishScope) => `/api${wishBasePath(scope)}/export.csv`,
};
