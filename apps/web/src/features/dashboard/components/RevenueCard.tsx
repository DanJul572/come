import type { DashboardSummary } from "@come/shared";
import { formatRupiah } from "@/shared/lib/format";
import { Card } from "@/shared/ui/card";
import { formatMonth } from "../lib/summary-text";

/** Rule 5: payments recorded for the current WIB month. Not a link (no recap page). */
export function RevenueCard({ revenue }: { revenue: DashboardSummary["revenueThisMonth"] }) {
  return (
    <Card className="flex flex-wrap items-baseline gap-x-3 gap-y-1 p-4 sm:px-6">
      <h2 className="text-sm text-muted-foreground">Pendapatan {formatMonth(revenue.year, revenue.month)}</h2>
      <p>
        <span className="text-xl font-semibold tabular-nums">{formatRupiah(revenue.amount)}</span>{" "}
        <span className="text-sm text-muted-foreground">
          {revenue.count === 0 ? "(belum ada pembayaran)" : `(${revenue.count} pembayaran)`}
        </span>
      </p>
    </Card>
  );
}
