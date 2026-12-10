"use client";

import {
  RSVP_PAGE_SIZE_DEFAULT,
  RSVP_PORTAL_DELETE_HINT,
  type RsvpAttendanceFilter,
  type RsvpItem,
  type RsvpRegisteredFilter,
} from "@come/shared";
import { Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { usePageSize } from "@/shared/hooks/usePageSize";
import { formatThousands } from "@/shared/lib/format";
import { pageCountOf } from "@/shared/lib/pagination";
import { scrollToElementIfPassed } from "@/shared/lib/scroll";
import { BackToTop } from "@/shared/ui/back-to-top";
import { buttonClassName } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import { LoadMore } from "@/shared/ui/load-more";
import { Pagination } from "@/shared/ui/pagination";
import { Select } from "@/shared/ui/select";
import { rsvpApi, type RsvpScope } from "../api/rsvp.api";
import { useRsvpSummary, useRsvps, useRsvpsInfinite } from "../queries/useRsvps";
import { DeleteRsvpDialog } from "./DeleteRsvpDialog";
import { RsvpCardList } from "./RsvpCardList";
import { RsvpSummaryCards } from "./RsvpSummaryCards";
import { RsvpTable } from "./RsvpTable";

interface RsvpManagerProps {
  scope: RsvpScope;
  /** The admin deletes (e.g. spam); the customer portal only looks (docs/features/09-rsvp.md rule 12). */
  canDelete: boolean;
}

/** Cards loaded per step on phones; the table's rows per page are picked by the admin (usePageSize). */
const PHONE_PAGE_SIZE = RSVP_PAGE_SIZE_DEFAULT;

/**
 * The RSVPs of one invitation: the admin's RSVP tab now, the portal's Kehadiran tab later
 * (fitur 11). Recap cards, CSV download, search and filters, then a table from 1024 px or
 * cards that load as they scroll below it (docs/features/09-rsvp.md §8).
 */
export function RsvpManager({ scope, canDelete }: RsvpManagerProps) {
  const [search, setSearch] = useState("");
  const [attendance, setAttendance] = useState<RsvpAttendanceFilter>("all");
  const [registered, setRegistered] = useState<RsvpRegisteredFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = usePageSize("rsvps", RSVP_PAGE_SIZE_DEFAULT);
  const listStart = useRef<HTMLDivElement>(null);
  const [deleting, setDeleting] = useState<RsvpItem | null>(null);
  const q = useDebouncedValue(search.trim(), 300);
  // Same breakpoint as the guest list: the admin sidebar makes a narrower table unreadable.
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const summary = useRsvpSummary(scope);
  const paged = useRsvps(scope, { q, attendance, registered, page, pageSize }, isDesktop);
  const infinite = useRsvpsInfinite(scope, { q, attendance, registered, pageSize: PHONE_PAGE_SIZE }, !isDesktop);
  const query = isDesktop ? paged : infinite;
  const items = (isDesktop ? paged.data?.items : infinite.data?.pages.flatMap((p) => p.items)) ?? [];
  const total = (isDesktop ? paged.data?.total : infinite.data?.pages[0]?.total) ?? 0;
  const pageCount = pageCountOf(total, pageSize);
  const filtered = q.length >= 2 || attendance !== "all" || registered !== "all";

  // Deleting the last RSVP of the last page: go back to the page that still exists.
  const emptyPage = isDesktop && paged.isSuccess && paged.data.items.length === 0 && page > 1;
  useEffect(() => {
    if (emptyPage) setPage(pageCount);
  }, [emptyPage, pageCount]);

  const listProps = { items, canDelete, onDelete: (rsvp: RsvpItem) => setDeleting(rsvp) };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {summary.data ? (
            <>
              Total <strong className="text-foreground">{formatThousands(summary.data.total)}</strong> respons
            </>
          ) : (
            " "
          )}
        </p>
        <a
          href={rsvpApi.exportUrl(scope)}
          download
          className={buttonClassName({ variant: "outline", className: "max-sm:h-11" })}
        >
          <Download />
          Unduh CSV
        </a>
      </div>

      {summary.isError ? (
        <LoadError message={summary.error.message} onRetry={() => void summary.refetch()} />
      ) : summary.data ? (
        <RsvpSummaryCards summary={summary.data} />
      ) : null}

      {canDelete ? null : <p className="text-sm text-muted-foreground">{RSVP_PORTAL_DELETE_HINT}</p>}

      {/* Phones: search across, the two filters side by side below it. */}
      <div
        ref={listStart}
        className="grid scroll-mt-[calc(var(--portal-top,0px)+1rem)] grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_11rem_11rem]"
      >
        <div className="col-span-2 space-y-1.5 sm:col-span-1">
          <Label htmlFor="rsvp-search">Cari</Label>
          <Input
            id="rsvp-search"
            type="search"
            placeholder="Nama atau nomor WA"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rsvp-attendance">Kehadiran</Label>
          <Select
            id="rsvp-attendance"
            value={attendance}
            onChange={(event) => {
              setAttendance(event.target.value as RsvpAttendanceFilter);
              setPage(1);
            }}
          >
            <option value="all">Semua</option>
            <option value="HADIR">Hadir</option>
            <option value="RAGU">Masih Ragu</option>
            <option value="TIDAK_HADIR">Tidak Hadir</option>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rsvp-registered">Tamu</Label>
          <Select
            id="rsvp-registered"
            value={registered}
            onChange={(event) => {
              setRegistered(event.target.value as RsvpRegisteredFilter);
              setPage(1);
            }}
          >
            <option value="all">Semua</option>
            <option value="yes">Terdaftar</option>
            <option value="no">Tidak terdaftar</option>
          </Select>
        </div>
      </div>

      {query.isPending ? <p className="text-sm text-muted-foreground">Memuat…</p> : null}
      {query.isError ? <LoadError message={query.error.message} onRetry={() => void query.refetch()} /> : null}

      {query.isSuccess && items.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            {filtered
              ? "Tidak ada respons yang cocok dengan pencarian atau filter."
              : "Belum ada tamu yang mengonfirmasi kehadiran."}
          </CardContent>
        </Card>
      ) : null}

      {!isDesktop && infinite.isSuccess && items.length > 0 ? (
        <p className="text-sm text-muted-foreground tabular-nums">
          {formatThousands(total)} {filtered ? "respons cocok" : "respons"}
          {items.length < total ? ` · ${formatThousands(items.length)} ditampilkan` : null}
        </p>
      ) : null}

      {query.isSuccess && items.length > 0 ? (
        isDesktop ? (
          <Card>
            <CardContent className="p-0">
              <RsvpTable {...listProps} />
            </CardContent>
          </Card>
        ) : (
          <RsvpCardList {...listProps} />
        )
      ) : null}

      {isDesktop && paged.isSuccess ? (
        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          noun="respons"
          onPageChange={(next) => {
            setPage(next);
            scrollToElementIfPassed(listStart.current);
          }}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      ) : null}

      {!isDesktop && infinite.isSuccess && items.length > 0 ? (
        <LoadMore
          loaded={items.length}
          total={total}
          noun="respons"
          hasNextPage={infinite.hasNextPage}
          loadingMore={infinite.isFetchingNextPage}
          paused={infinite.isPlaceholderData || (infinite.isFetching && !infinite.isFetchingNextPage)}
          failed={infinite.isFetchNextPageError}
          onLoadMore={() => void infinite.fetchNextPage({ cancelRefetch: false })}
        />
      ) : null}
      {isDesktop ? null : <BackToTop target={listStart} label="Kembali ke pencarian respons" />}

      {canDelete && deleting ? <DeleteRsvpDialog scope={scope} rsvp={deleting} onClose={() => setDeleting(null)} /> : null}
    </div>
  );
}
