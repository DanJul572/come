import type { RsvpAttendance } from "@come/shared";
import { Badge } from "@/shared/ui/badge";
import { cn } from "@/shared/lib/utils";

const LOOK: Record<RsvpAttendance, { label: string; className: string }> = {
  HADIR: { label: "Hadir", className: "border-transparent bg-green-100 text-green-800" },
  RAGU: { label: "Ragu", className: "border-transparent bg-amber-100 text-amber-900" },
  TIDAK_HADIR: { label: "Tidak Hadir", className: "border-transparent bg-muted text-muted-foreground" },
};

/**
 * "Hadir · 2", "Ragu · 1", "Tidak Hadir" (docs/features/09-rsvp.md rule 19). Used by the
 * RSVP list and by the RSVP column of the guest list.
 */
export function AttendanceBadge({ attendance, pax, className }: { attendance: RsvpAttendance; pax?: number; className?: string }) {
  const look = LOOK[attendance];
  const showPax = pax !== undefined && attendance !== "TIDAK_HADIR";
  return <Badge className={cn(look.className, className)}>{showPax ? `${look.label} · ${pax}` : look.label}</Badge>;
}
