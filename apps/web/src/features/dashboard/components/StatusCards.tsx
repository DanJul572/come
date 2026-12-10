import { EFFECTIVE_STATUSES, EFFECTIVE_STATUS_LABELS, type EffectiveStatus } from "@come/shared";
import { CalendarX, CircleCheck, CirclePause, FilePen, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/shared/lib/utils";

const looks: Record<EffectiveStatus, { icon: LucideIcon; chip: string }> = {
  DRAF: { icon: FilePen, chip: "bg-muted text-muted-foreground" },
  AKTIF: { icon: CircleCheck, chip: "bg-green-100 text-green-700" },
  NONAKTIF: { icon: CirclePause, chip: "bg-amber-100 text-amber-700" },
  BERAKHIR: { icon: CalendarX, chip: "bg-red-100 text-red-700" },
};

/**
 * Rule 4: one card per status; the whole card links to the invitation list with that
 * filter, which counts with the same where-clause. 2×2 on phones, 4 columns from md.
 */
export function StatusCards({ counts }: { counts: Record<EffectiveStatus, number> }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {EFFECTIVE_STATUSES.map((status) => {
        const { icon: Icon, chip } = looks[status];
        return (
          <li key={status}>
            <Link
              href={`/admin/undangan?status=${status}`}
              className="block rounded-lg border bg-card p-4 shadow-sm transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
                {EFFECTIVE_STATUS_LABELS[status]}
                <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-md", chip)}>
                  <Icon className="size-4" />
                </span>
              </span>
              <span className="mt-1 block text-3xl font-semibold tabular-nums">{counts[status]}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
