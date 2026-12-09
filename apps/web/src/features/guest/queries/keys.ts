import type { GuestListParams, GuestScope } from "../api/guest.api";

function scopeKey(scope: GuestScope): string {
  return scope.kind === "admin" ? `admin:${scope.invitationId}` : `portal:${scope.token}`;
}

/** Query keys in one place, so invalidation never misses because of a typo. */
export const guestKeys = {
  all: ["guests"] as const,
  /** Every list of one invitation (paged and "load more"). */
  scope: (scope: GuestScope) => [...guestKeys.all, scopeKey(scope)] as const,
  page: (scope: GuestScope, params: GuestListParams) => [...guestKeys.scope(scope), "page", params] as const,
  infinite: (scope: GuestScope, params: Omit<GuestListParams, "page">) =>
    [...guestKeys.scope(scope), "infinite", params] as const,
};
