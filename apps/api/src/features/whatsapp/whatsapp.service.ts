import {
  WA_MESSAGE_READ_ONLY_MESSAGE,
  PORTAL_PREPARING_MESSAGE,
  getPortalAccessLevel,
  type GuestItem,
  type UpdateWaMessageInput,
  type WaMessageDetail,
} from "@come/shared";
import { AppError } from "../../shared/errors/AppError";
import { categoryService } from "../category";
import { guestService, type GuestActor } from "../guest";
import { whatsappRepository, type WhatsappInvitationRow } from "./whatsapp.repository";

/**
 * Business rules of the WhatsApp feature: docs/features/10-whatsapp.md §5.
 * Every function takes the actor, so the customer portal (fitur 11) reuses the same rules
 * through its own routes: rule 8 and rule 17 are checked here, not in the routes.
 * The wa.me link itself is built in the browser (rule 10); the API only stores the
 * message and the "sudah dikirim" marker.
 */

/** Same actors as the guest list: the portal middleware of fitur 11 resolves the token. */
export type WhatsappActor = GuestActor;

const INVITATION_NOT_FOUND_MESSAGE = "Undangan tidak ditemukan";

/**
 * The invitation, if the actor may see (or, with `write`, change) its message. The demo
 * invitation has no guests to send to: 404. Rule 8: the admin in any status; the
 * customer changes it while AKTIF and only sees it while BERAKHIR.
 */
async function requireInvitation(invitationId: string, actor: WhatsappActor, write: boolean): Promise<WhatsappInvitationRow> {
  const invitation = await whatsappRepository.findInvitation(invitationId);
  if (!invitation || invitation.isDemo) throw AppError.notFound(INVITATION_NOT_FOUND_MESSAGE);
  if (actor.kind === "admin") return invitation;

  const access = getPortalAccessLevel(invitation);
  if (access === "write") return invitation;
  if (access === "read") {
    if (write) throw AppError.forbidden(WA_MESSAGE_READ_ONLY_MESSAGE);
    return invitation;
  }
  // A paid online order being prepared (fitur 16 rule 17): the default message can be read
  // (the guest list builds its links with it), changing and sending start after publishing.
  if (access === "prepare") {
    if (write) throw AppError.forbidden(PORTAL_PREPARING_MESSAGE);
    return invitation;
  }
  throw AppError.portalClosed();
}

function toIsoDay(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null;
}

/** Rule 5: the invitation's own message, else the category default (resolved on every read). */
function toDetail(invitation: WhatsappInvitationRow, waMessage: string | null, defaultMessage: string): WaMessageDetail {
  return {
    message: waMessage ?? defaultMessage,
    isDefault: waMessage === null,
    defaultMessage,
    context: { title: invitation.title, eventDate: toIsoDay(invitation.eventDate) },
  };
}

export const whatsappService = {
  async getMessage(invitationId: string, actor: WhatsappActor): Promise<WaMessageDetail> {
    const invitation = await requireInvitation(invitationId, actor, false);
    const defaultMessage = await categoryService.getDefaultWaMessage(invitation.categoryCode);
    return toDetail(invitation, invitation.waMessage, defaultMessage);
  },

  /**
   * Rule 4 is checked by the request schema. Rule 6: the same text as the category
   * default is stored as null, so the invitation keeps following the default.
   */
  async saveMessage(invitationId: string, input: UpdateWaMessageInput, actor: WhatsappActor): Promise<WaMessageDetail> {
    const invitation = await requireInvitation(invitationId, actor, true);
    const defaultMessage = await categoryService.getDefaultWaMessage(invitation.categoryCode);
    const own = input.message === defaultMessage ? null : input.message;
    const saved = await whatsappRepository.saveMessage(invitationId, own);
    return toDetail(invitation, saved.waMessage, defaultMessage);
  },

  /** Rule 7: "Kembalikan ke Default". */
  async resetMessage(invitationId: string, actor: WhatsappActor): Promise<WaMessageDetail> {
    const invitation = await requireInvitation(invitationId, actor, true);
    const defaultMessage = await categoryService.getDefaultWaMessage(invitation.categoryCode);
    await whatsappRepository.saveMessage(invitationId, null);
    return toDetail(invitation, null, defaultMessage);
  },

  /** Rules 13–17. The guest list owns sent_at, so the guest feature does the write. */
  setSent(invitationId: string, guestId: string, sent: boolean, actor: WhatsappActor): Promise<GuestItem> {
    return guestService.setSent(invitationId, guestId, sent, actor);
  },
};
