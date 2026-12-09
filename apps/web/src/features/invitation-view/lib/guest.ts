import type { PublicInvitationView } from "@come/shared";
import type { ViewContext } from "@/templates/_core/types";

/** Reads a query parameter the way Next.js gives it: the first value wins. */
export function firstParam(value: string | string[] | undefined): string | null {
  const first = Array.isArray(value) ? value[0] : value;
  return first ?? null;
}

/**
 * Who the page greets (docs/features/07-tampilan-undangan.md §5, questionnaire 07 A4):
 * 1. the registered guest the API found for ?g= (name locked in the RSVP form, previous
 *    answer filled in, docs/features/09-rsvp.md rule 8);
 * 2. otherwise the free name of ?to= (already tidied by readGuestNameParam);
 * 3. otherwise nobody: the template shows the generic greeting.
 */
export function resolveGuest(apiGuest: PublicInvitationView["guest"], freeName: string | null): ViewContext["guest"] {
  if (apiGuest) return { name: apiGuest.name, code: apiGuest.code, registered: true, rsvp: apiGuest.rsvp };
  return { name: freeName, code: null, registered: false, rsvp: null };
}
