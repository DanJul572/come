import type { GuestRsvp } from "@come/shared";
import { AttendanceBadge } from "@/features/rsvp";
import { Badge } from "@/shared/ui/badge";

/**
 * RSVP status of a guest: "Hadir · 2", "Ragu · 1", "Tidak Hadir" or "Belum RSVP"
 * (docs/features/09-rsvp.md rule 19). Shown under the sent status, so it needs a word
 * instead of a bare "—".
 */
export function GuestRsvpStatus({ rsvp }: { rsvp: GuestRsvp | null }) {
  if (!rsvp) return <Badge variant="outline">Belum RSVP</Badge>;
  return <AttendanceBadge attendance={rsvp.attendance} pax={rsvp.pax} />;
}
