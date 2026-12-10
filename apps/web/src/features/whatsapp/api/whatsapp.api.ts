import type { UpdateWaMessageInput, WaMessageDetail } from "@come/shared";
import { apiRequest } from "@/shared/lib/http";

/**
 * Who edits the message: the admin dashboard, or the customer portal (fitur 11). Both
 * have the same endpoints under a different prefix (docs/features/10-whatsapp.md §7).
 */
export type WhatsappScope = { kind: "admin"; invitationId: string } | { kind: "portal"; token: string };

function messagePath(scope: WhatsappScope): string {
  return scope.kind === "admin"
    ? `/admin/invitations/${encodeURIComponent(scope.invitationId)}/wa-message`
    : `/portal/${encodeURIComponent(scope.token)}/wa-message`;
}

/** One function per endpoint. No React here. "Sudah dikirim" lives in the guest feature. */
export const whatsappApi = {
  getMessage: (scope: WhatsappScope) => apiRequest<WaMessageDetail>(messagePath(scope)),
  saveMessage: (scope: WhatsappScope, input: UpdateWaMessageInput) =>
    apiRequest<WaMessageDetail>(messagePath(scope), { method: "PUT", body: input }),
  resetMessage: (scope: WhatsappScope) => apiRequest<WaMessageDetail>(messagePath(scope), { method: "DELETE" }),
};
