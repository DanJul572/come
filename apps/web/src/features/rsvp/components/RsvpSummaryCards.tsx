import type { RsvpSummary } from "@come/shared";
import { formatThousands } from "@/shared/lib/format";
import { Card, CardContent } from "@/shared/ui/card";

function SummaryCard({ title, value, detail }: { title: string; value: string; detail: string }) {
  return (
    <Card>
      <CardContent className="space-y-1 p-4">
        <p className="text-sm text-muted-foreground">{title}</p>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}

/** The 4 recap cards (docs/features/09-rsvp.md §5 Rekap): every RSVP, never the filtered list. */
export function RsvpSummaryCards({ summary }: { summary: RsvpSummary }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <SummaryCard
        title="Hadir"
        value={`${formatThousands(summary.hadir.pax)} orang`}
        detail={`${formatThousands(summary.hadir.responses)} respons`}
      />
      <SummaryCard
        title="Masih Ragu"
        value={`${formatThousands(summary.ragu.pax)} orang`}
        detail={`${formatThousands(summary.ragu.responses)} respons`}
      />
      <SummaryCard
        title="Tidak Hadir"
        value={formatThousands(summary.tidakHadir.responses)}
        detail="respons"
      />
      <SummaryCard
        title="Belum Merespons"
        value={formatThousands(summary.guests.notResponded)}
        detail={`dari ${formatThousands(summary.guests.total)} tamu terdaftar`}
      />
    </div>
  );
}
