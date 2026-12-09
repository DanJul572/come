import type { EffectiveStatus, InvitationContent } from "@come/shared";

/** Key of the RSVP section in every category that has one. */
export const RSVP_SECTION_KEY = "rsvp";

export type RsvpViewMode = "public" | "preview" | "demo";

/**
 * docs/features/09-rsvp.md rule 3 (and 07 rule 12): when the form is open. Used by the
 * invitation page (rsvp.open) and by the submit endpoint, so both always agree.
 * Preview ignores the status (questionnaire 07 D3): the customer must see the form of a
 * draft. The demo is always open.
 */
export function isRsvpOpen(
  invitation: { content: unknown; rsvpDeadline: Date | null },
  mode: RsvpViewMode,
  status: EffectiveStatus,
  now: Date,
): boolean {
  if (mode === "demo") return true;
  const content = invitation.content as InvitationContent | null;
  if (!content?.[RSVP_SECTION_KEY]?.enabled) return false;
  if (invitation.rsvpDeadline !== null && now.getTime() > invitation.rsvpDeadline.getTime()) return false;
  return mode === "preview" || status === "AKTIF";
}
