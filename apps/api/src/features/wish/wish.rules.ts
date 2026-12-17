import { WISH_SECTION_KEY, type EffectiveStatus, type InvitationContent } from "@come/shared";

export type WishViewMode = "public" | "preview" | "demo";

/** Whether the wishes section is on: the list shows only then (rule 6). */
export function isWishSectionEnabled(content: unknown): boolean {
  return (content as InvitationContent | null)?.[WISH_SECTION_KEY]?.enabled === true;
}

/**
 * docs/features/17-ucapan.md rule 6: when the form takes wishes. Used by the invitation
 * page (wishes.open) and by the submit endpoint, so both always agree. There is no
 * deadline of its own. Preview ignores the status, as for the RSVP (rule 8): the customer
 * must see the form of a draft. The demo is always open; neither of them saves.
 */
export function isWishOpen(content: unknown, mode: WishViewMode, status: EffectiveStatus): boolean {
  if (mode === "demo") return true;
  if (!isWishSectionEnabled(content)) return false;
  return mode === "preview" || status === "AKTIF";
}
