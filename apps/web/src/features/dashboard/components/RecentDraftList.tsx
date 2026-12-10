import type { DashboardSummary } from "@come/shared";
import { ArrowRight, FilePen } from "lucide-react";
import Link from "next/link";
import { buttonClassName } from "@/shared/ui/button";
import { changedAgoText } from "../lib/summary-text";
import { EmptyText, InvitationTitle, MetaLine, SummaryList, SummaryRow, SummarySection } from "./SummarySection";

interface RecentDraftListProps {
  drafts: DashboardSummary["recentDrafts"];
  /** Every DRAF invitation (the Draf card), for "Lihat semua draf (N)". */
  draftCount: number;
  today: string;
}

/** Rules 12–14: the 5 most recently changed drafts. */
export function RecentDraftList({ drafts, draftCount, today }: RecentDraftListProps) {
  return (
    <SummarySection title="Draf terbaru" icon={FilePen}>
      {drafts.length === 0 ? (
        <EmptyText>Tidak ada draf.</EmptyText>
      ) : (
        <>
          <SummaryList>
            {drafts.map((item) => (
              <SummaryRow
                key={item.id}
                actions={
                  <Link href={`/admin/undangan/${item.id}`} className={buttonClassName({ variant: "outline" })}>
                    Buka
                  </Link>
                }
              >
                <InvitationTitle title={item.title} />
                <MetaLine parts={[item.customerName, `diubah ${changedAgoText(today, item.updatedAt)}`]} />
              </SummaryRow>
            ))}
          </SummaryList>
          <Link
            href="/admin/undangan?status=DRAF"
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
          >
            Lihat semua draf ({draftCount})
            <ArrowRight className="size-4" />
          </Link>
        </>
      )}
    </SummarySection>
  );
}
