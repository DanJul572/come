import { EFFECTIVE_STATUSES, EFFECTIVE_STATUS_LABELS, type EffectiveStatus } from "@come/shared";
import Link from "next/link";
import { cn } from "@/shared/lib/utils";

const accents: Record<EffectiveStatus, string> = {
  DRAF: "bg-muted-foreground/60",
  AKTIF: "bg-green-600",
  NONAKTIF: "bg-amber-500",
  BERAKHIR: "bg-red-600",
};

/**
 * Rule 4: one card per status; the whole card links to the invitation list with that
 * filter, which counts with the same where-clause. 2×2 on phones, 4 columns from md.
 */
export function StatusCards({ counts }: { counts: Record<EffectiveStatus, number> }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {EFFECTIVE_STATUSES.map((status) => (
        <li key={status}>
          <Link
            href={`/admin/undangan?status=${status}`}
            className="block rounded-lg border bg-card p-4 shadow-sm transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className={cn("size-2 rounded-full", accents[status])} aria-hidden="true" />
              {EFFECTIVE_STATUS_LABELS[status]}
            </span>
            <span className="mt-1 block text-3xl font-semibold tabular-nums">{counts[status]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
