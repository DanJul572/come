"use client";

import type { DashboardSummary } from "@come/shared";
import { Plus } from "lucide-react";
import Link from "next/link";
import { buttonClassName } from "@/shared/ui/button";
import { LoadError } from "@/shared/ui/load-error";
import { useDashboardSummary } from "../queries/useDashboardSummary";
import { EndingSoonList } from "./EndingSoonList";
import { RecentDraftList } from "./RecentDraftList";
import { RevenueCard } from "./RevenueCard";
import { StatusCards } from "./StatusCards";
import { PaidNotPublishedList } from "./PaidNotPublishedList";
import { UnpaidList } from "./UnpaidList";

/** /admin: the Ringkasan page (docs/features/13-dashboard-admin.md §4 and §8). */
export function DashboardSummaryView() {
  const summary = useDashboardSummary();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Ringkasan</h1>
      {summary.isPending ? (
        <SummarySkeleton />
      ) : summary.isError ? (
        <LoadError message={summary.error.message} onRetry={() => void summary.refetch()} />
      ) : (
        <SummaryContent data={summary.data} />
      )}
    </div>
  );
}

function SummaryContent({ data }: { data: DashboardSummary }) {
  const { statusCounts, today } = data;
  const noInvitations = Object.values(statusCounts).every((count) => count === 0);

  return (
    <div className="space-y-4">
      <StatusCards counts={statusCounts} />
      {noInvitations ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed bg-background p-4 text-sm">
          <span className="text-muted-foreground">Belum ada undangan.</span>
          <Link href="/admin/undangan/baru" className={buttonClassName()}>
            <Plus />
            Buat Undangan
          </Link>
        </div>
      ) : null}
      <RevenueCard revenue={data.revenueThisMonth} />
      <EndingSoonList endingSoon={data.endingSoon} today={today} />
      <UnpaidList unpaid={data.unpaidActivated} />
      <PaidNotPublishedList items={data.paidNotPublished} today={today} />
      <RecentDraftList drafts={data.recentDrafts} draftCount={statusCounts.DRAF} today={today} />
    </div>
  );
}

/** Grey blocks in the shape of the page while the first numbers load. */
function SummarySkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Memuat ringkasan">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-[6.625rem] animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
      <div className="h-14 animate-pulse rounded-lg bg-muted" />
      <div className="h-48 animate-pulse rounded-lg bg-muted" />
      <div className="h-40 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}
