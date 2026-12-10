"use client";

import {
  RSVP_PAGE_SIZE_DEFAULT,
  RSVP_PORTAL_DELETE_HINT,
  type RsvpAttendanceFilter,
  type RsvpItem,
  type RsvpRegisteredFilter,
} from "@come/shared";
import { useEffect, useState } from "react";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { formatThousands } from "@/shared/lib/format";
import { Button, buttonClassName } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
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

const PAGE_SIZE = RSVP_PAGE_SIZE_DEFAULT;

/**
 * The RSVPs of one invitation: the admin's RSVP tab now, the portal's Kehadiran tab later
 * (fitur 11). Recap cards, CSV download, search and filters, then a table from 1024 px or
 * cards with "Muat lebih banyak" below it (docs/features/09-rsvp.md §8).
 */
export function RsvpManager({ scope, canDelete }: RsvpManagerProps) {
  const [search, setSearch] = useState("");
  const [attendance, setAttendance] = useState<RsvpAttendanceFilter>("all");
  const [registered, setRegistered] = useState<RsvpRegisteredFilter>("all");
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<RsvpItem | null>(null);
  const q = useDebouncedValue(search.trim(), 300);
  // Same breakpoint as the guest list: the admin sidebar makes a narrower table unreadable.
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const summary = useRsvpSummary(scope);
  const paged = useRsvps(scope, { q, attendance, registered, page, pageSize: PAGE_SIZE }, isDesktop);
  const infinite = useRsvpsInfinite(scope, { q, attendance, registered, pageSize: PAGE_SIZE }, !isDesktop);
  const query = isDesktop ? paged : infinite;
  const items = (isDesktop ? paged.data?.items : infinite.data?.pages.flatMap((p) => p.items)) ?? [];
  const total = (isDesktop ? paged.data?.total : infinite.data?.pages[0]?.total) ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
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
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_11rem_11rem]">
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

      {isDesktop && paged.isSuccess && total > PAGE_SIZE ? (
        <nav aria-label="Halaman" className="flex items-center justify-between gap-4 text-sm">
          <p className="text-muted-foreground">
            Halaman {page} dari {pageCount} · {formatThousands(total)} respons
          </p>
          <div className="flex gap-2">
            <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Sebelumnya
            </Button>
            <Button variant="outline" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>
              Berikutnya
            </Button>
          </div>
        </nav>
      ) : null}

      {!isDesktop && infinite.hasNextPage ? (
        <Button
          variant="outline"
          className="w-full"
          disabled={infinite.isFetchingNextPage}
          onClick={() => void infinite.fetchNextPage()}
        >
          {infinite.isFetchingNextPage ? "Memuat…" : `Muat lebih banyak (${formatThousands(total - items.length)} lagi)`}
        </Button>
      ) : null}

      {canDelete && deleting ? <DeleteRsvpDialog scope={scope} rsvp={deleting} onClose={() => setDeleting(null)} /> : null}
    </div>
  );
}
