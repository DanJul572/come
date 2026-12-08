import type { InvitationListFilter } from "../api/invitation.api";

/** Query keys in one place, so invalidation never misses because of a typo. */
export const invitationKeys = {
  all: ["invitations"] as const,
  lists: () => [...invitationKeys.all, "list"] as const,
  list: (filter: InvitationListFilter) => [...invitationKeys.lists(), filter] as const,
  detail: (id: string) => [...invitationKeys.all, "detail", id] as const,
  demo: (categoryCode: string) => [...invitationKeys.all, "demo", categoryCode] as const,
  portal: (id: string) => [...invitationKeys.all, "portal", id] as const,
  slug: (slug: string, invitationId?: string) => [...invitationKeys.all, "slug", slug, invitationId ?? null] as const,
};
