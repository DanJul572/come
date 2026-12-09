import type { RsvpListParams, RsvpScope } from "../api/rsvp.api";

function scopeKey(scope: RsvpScope): string {
  return scope.kind === "admin" ? `admin:${scope.invitationId}` : `portal:${scope.token}`;
}

/** Query keys in one place, so invalidation never misses because of a typo. */
export const rsvpKeys = {
  all: ["rsvps"] as const,
  /** Every list and the summary of one invitation. */
  scope: (scope: RsvpScope) => [...rsvpKeys.all, scopeKey(scope)] as const,
  summary: (scope: RsvpScope) => [...rsvpKeys.scope(scope), "summary"] as const,
  page: (scope: RsvpScope, params: RsvpListParams) => [...rsvpKeys.scope(scope), "page", params] as const,
  infinite: (scope: RsvpScope, params: Omit<RsvpListParams, "page">) =>
    [...rsvpKeys.scope(scope), "infinite", params] as const,
};
