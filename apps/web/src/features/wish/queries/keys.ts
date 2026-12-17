import type { WishListParams, WishScope } from "../api/wish.api";

function scopeKey(scope: WishScope): string {
  return scope.kind === "admin" ? `admin:${scope.invitationId}` : `portal:${scope.token}`;
}

/** Query keys in one place, so invalidation never misses because of a typo. */
export const wishKeys = {
  all: ["wishes"] as const,
  /** Every list and the summary of one invitation. */
  scope: (scope: WishScope) => [...wishKeys.all, scopeKey(scope)] as const,
  summary: (scope: WishScope) => [...wishKeys.scope(scope), "summary"] as const,
  page: (scope: WishScope, params: WishListParams) => [...wishKeys.scope(scope), "page", params] as const,
  infinite: (scope: WishScope, params: Omit<WishListParams, "page">) =>
    [...wishKeys.scope(scope), "infinite", params] as const,
};
