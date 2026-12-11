import { getEffectiveStatus, type StatusSource } from "../invitation/status";

/** What the customer may do with an invitation in the portal. */
export type PortalAccessLevel = "write" | "read" | "closed";

/**
 * docs/features/11-portal-customer.md rule 9, also for the content and settings of fitur 15:
 * AKTIF = change, BERAKHIR = view only, DRAF and NONAKTIF = closed. The ONE place for this
 * rule of content, settings and uploads, so fitur 16 (portal of a paid draft) changes it here.
 */
export function getPortalAccessLevel(invitation: StatusSource, now: Date = new Date()): PortalAccessLevel {
  const status = getEffectiveStatus(invitation, now);
  if (status === "AKTIF") return "write";
  if (status === "BERAKHIR") return "read";
  return "closed";
}
