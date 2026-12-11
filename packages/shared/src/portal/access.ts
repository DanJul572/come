import { getEffectiveStatus, type StatusSource } from "../invitation/status";
import type { InvitationSource } from "../types/invitation";

/** What the rule needs: the status, and whether the invitation was bought online. */
export interface PortalAccessSource extends StatusSource {
  source: InvitationSource;
}

/**
 * What the customer may do with an invitation in the portal:
 * - prepare: a paid online order not published yet (docs/features/16-pemesanan-online.md
 *   rule 17): content, settings, guests and publishing; no WhatsApp sending, no RSVPs yet;
 * - write: AKTIF; read: BERAKHIR (view only); closed: NONAKTIF.
 */
export type PortalAccessLevel = "prepare" | "write" | "read" | "closed";

/**
 * docs/features/11-portal-customer.md rule 9, fitur 15 rule 2 and fitur 16 rule 17. The
 * ONE place for this rule. A DRAF made by the admin stays closed (it has no portal yet).
 */
export function getPortalAccessLevel(invitation: PortalAccessSource, now: Date = new Date()): PortalAccessLevel {
  const status = getEffectiveStatus(invitation, now);
  if (status === "DRAF") return invitation.source === "ONLINE" ? "prepare" : "closed";
  if (status === "AKTIF") return "write";
  if (status === "BERAKHIR") return "read";
  return "closed";
}

/** Content, settings, images and guests may be changed (preparation or live). */
export function canChangeInPortal(level: PortalAccessLevel): boolean {
  return level === "prepare" || level === "write";
}
