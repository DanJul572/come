import type { DashboardSummary } from "@come/shared";
import { ReceiptText } from "lucide-react";
import Link from "next/link";
import { buttonClassName } from "@/shared/ui/button";
import { StatusBadge } from "@/shared/ui/status-badge";
import { InvitationTitle, MetaLine, SummaryList, SummaryRow, SummarySection } from "./SummarySection";

/**
 * Rules 10–11: activated once, no payment recorded. Buka opens the Pembayaran tab.
 * Hidden when there is none.
 */
export function UnpaidList({ unpaid }: { unpaid: DashboardSummary["unpaidActivated"] }) {
  if (unpaid.total === 0) return null;

  return (
    <SummarySection
      title={`Belum ada catatan pembayaran (${unpaid.total})`}
      icon={ReceiptText}
      iconClassName="text-red-600"
    >
      <SummaryList>
        {unpaid.items.map((item) => (
          <SummaryRow
            key={item.id}
            actions={
              <Link
                href={`/admin/undangan/${item.id}?tab=pembayaran`}
                className={buttonClassName({ variant: "outline" })}
              >
                Buka
              </Link>
            }
          >
            <InvitationTitle title={item.title} />
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={item.status} />
              <MetaLine parts={[item.customerName]} />
            </div>
          </SummaryRow>
        ))}
      </SummaryList>
    </SummarySection>
  );
}
