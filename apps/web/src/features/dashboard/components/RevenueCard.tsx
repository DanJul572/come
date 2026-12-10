import type { DashboardSummary } from "@come/shared";
import { Wallet } from "lucide-react";
import { formatRupiah } from "@/shared/lib/format";
import { Card } from "@/shared/ui/card";
import { formatMonth } from "../lib/summary-text";

/** Rule 5: payments recorded for the current WIB month. Not a link (no recap page). */
export function RevenueCard({ revenue }: { revenue: DashboardSummary["revenueThisMonth"] }) {
  return (
    <Card className="flex items-center gap-3 p-4 sm:px-6">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-sky-100 text-sky-700">
        <Wallet className="size-5" />
      </span>
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-sm text-muted-foreground">Pendapatan {formatMonth(revenue.year, revenue.month)}</h2>
        <p>
          <span className="text-xl font-semibold tabular-nums">{formatRupiah(revenue.amount)}</span>{" "}
          <span className="text-sm text-muted-foreground">
            {revenue.count === 0 ? "(belum ada pembayaran)" : `(${revenue.count} pembayaran)`}
          </span>
        </p>
      </div>
    </Card>
  );
}
