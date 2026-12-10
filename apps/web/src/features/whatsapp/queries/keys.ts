import type { WhatsappScope } from "../api/whatsapp.api";

function scopeKey(scope: WhatsappScope): string {
  return scope.kind === "admin" ? `admin:${scope.invitationId}` : `portal:${scope.token}`;
}

/** Query keys in one place, so invalidation never misses because of a typo. */
export const whatsappKeys = {
  all: ["whatsapp"] as const,
  message: (scope: WhatsappScope) => [...whatsappKeys.all, "message", scopeKey(scope)] as const,
};
