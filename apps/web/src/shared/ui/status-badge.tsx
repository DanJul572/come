import { EFFECTIVE_STATUS_LABELS, type EffectiveStatus } from "@come/shared";
import { cn } from "@/shared/lib/utils";
import { Badge } from "./badge";

const colors: Record<EffectiveStatus, string> = {
  DRAF: "border-transparent bg-muted text-foreground",
  AKTIF: "border-transparent bg-green-100 text-green-800",
  NONAKTIF: "border-transparent bg-amber-100 text-amber-900",
  BERAKHIR: "border-transparent bg-red-100 text-red-800",
};

/**
 * Draf / Aktif / Nonaktif / Berakhir, each with its own colour (docs/features/04-undangan.md §8
 * "badge warna"). Shared by the admin and the customer portal.
 */
export function StatusBadge({ status, className }: { status: EffectiveStatus; className?: string }) {
  return <Badge className={cn(colors[status], className)}>{EFFECTIVE_STATUS_LABELS[status]}</Badge>;
}
