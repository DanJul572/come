"use client";

import {
  WISH_PAGE_SIZE_DEFAULT,
  WISH_READ_ONLY_MESSAGE,
  type WishItem,
  type WishVisibilityFilter,
} from "@come/shared";
import { useEffect, useRef, useState } from "react";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { usePageSize } from "@/shared/hooks/usePageSize";
import { formatThousands } from "@/shared/lib/format";
import { pageCountOf } from "@/shared/lib/pagination";
import { scrollToElementIfPassed } from "@/shared/lib/scroll";
import { Alert } from "@/shared/ui/alert";
import { BackToTop } from "@/shared/ui/back-to-top";
import { buttonClassName } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import { LoadMore } from "@/shared/ui/load-more";
import { Pagination } from "@/shared/ui/pagination";
import { Select } from "@/shared/ui/select";
import { wishApi, type WishScope } from "../api/wish.api";
import { useUpdateWish } from "../queries/mutations";
import { useWishSummary, useWishes, useWishesInfinite } from "../queries/useWishes";
import { DeleteWishDialog } from "./DeleteWishDialog";
import { WishCardList } from "./WishCardList";
import { WishTable } from "./WishTable";

interface WishManagerProps {
  scope: WishScope;
  /** Portal while BERAKHIR: only look and download (docs/features/17-ucapan.md rule 24). */
  readOnly?: boolean;
}

/** Cards loaded per step on phones; the table's rows per page are picked by the user (usePageSize). */
const PHONE_PAGE_SIZE = WISH_PAGE_SIZE_DEFAULT;

/** "32 ucapan · 2 disembunyikan" (rule 29). */
export function wishSummaryText({ total, hidden }: { total: number; hidden: number }): string {
  const base = `${formatThousands(total)} ucapan`;
  return hidden > 0 ? `${base} · ${formatThousands(hidden)} disembunyikan` : base;
}

/**
 * The wishes of one invitation, for the admin's Ucapan tab and the portal's Kehadiran tab
 * (docs/features/17-ucapan.md §8, rules 23–31): summary, CSV, search and the visibility
 * filter, then a table from 1024 px or cards that load as they scroll below it. Hide, show
 * again and delete; nobody but the guest can change the text.
 */
export function WishManager({ scope, readOnly = false }: WishManagerProps) {
  const [search, setSearch] = useState("");
  const [visibility, setVisibility] = useState<WishVisibilityFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = usePageSize("wishes", WISH_PAGE_SIZE_DEFAULT);
  const listStart = useRef<HTMLDivElement>(null);
  const [deleting, setDeleting] = useState<WishItem | null>(null);
  const q = useDebouncedValue(search.trim(), 300);
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const summary = useWishSummary(scope);
  const paged = useWishes(scope, { q, visibility, page, pageSize }, isDesktop);
  const infinite = useWishesInfinite(scope, { q, visibility, pageSize: PHONE_PAGE_SIZE }, !isDesktop);
  const update = useUpdateWish(scope);
  const query = isDesktop ? paged : infinite;
  const items = (isDesktop ? paged.data?.items : infinite.data?.pages.flatMap((p) => p.items)) ?? [];
  const total = (isDesktop ? paged.data?.total : infinite.data?.pages[0]?.total) ?? 0;
  const pageCount = pageCountOf(total, pageSize);
  const filtered = q.length >= 2 || visibility !== "all";

  // Deleting or hiding the last wish of the last page: go back to the page that still exists.
  const emptyPage = isDesktop && paged.isSuccess && paged.data.items.length === 0 && page > 1;
  useEffect(() => {
    if (emptyPage) setPage(pageCount);
  }, [emptyPage, pageCount]);

  const listProps = {
    items,
    canManage: !readOnly,
    pendingId: update.isPending ? (update.variables?.id ?? null) : null,
    onToggleHidden: (wish: WishItem) => update.mutate({ id: wish.id, isHidden: !wish.isHidden }),
    onDelete: (wish: WishItem) => setDeleting(wish),
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {summary.data ? <strong className="text-foreground">{wishSummaryText(summary.data)}</strong> : " "}
        </p>
        <a
          href={wishApi.exportUrl(scope)}
          download
          className={buttonClassName({ variant: "outline", className: "max-sm:h-11" })}
        >
          Unduh CSV
        </a>
      </div>

      {summary.isError ? <LoadError message={summary.error.message} onRetry={() => void summary.refetch()} /> : null}
      {readOnly ? <p className="text-sm text-muted-foreground">{WISH_READ_ONLY_MESSAGE}</p> : null}
      {update.error ? <Alert variant="error">{update.error.message}</Alert> : null}

      <div
        ref={listStart}
        className="grid scroll-mt-[calc(var(--portal-top,0px)+1rem)] gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]"
      >
        <div className="space-y-1.5">
          <Label htmlFor="wish-search">Cari</Label>
          <Input
            id="wish-search"
            type="search"
            placeholder="Nama atau isi ucapan"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="wish-visibility">Tampilan</Label>
          <Select
            id="wish-visibility"
            value={visibility}
            onChange={(event) => {
              setVisibility(event.target.value as WishVisibilityFilter);
              setPage(1);
            }}
          >
            <option value="all">Semua</option>
            <option value="visible">Tampil</option>
            <option value="hidden">Tersembunyi</option>
          </Select>
        </div>
      </div>

      {query.isPending ? <p className="text-sm text-muted-foreground">Memuat…</p> : null}
      {query.isError ? <LoadError message={query.error.message} onRetry={() => void query.refetch()} /> : null}

      {query.isSuccess && items.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            {filtered ? "Tidak ada ucapan yang cocok dengan pencarian atau filter." : "Belum ada ucapan dari tamu."}
          </CardContent>
        </Card>
      ) : null}

      {!isDesktop && infinite.isSuccess && items.length > 0 ? (
        <p className="text-sm text-muted-foreground tabular-nums">
          {formatThousands(total)} {filtered ? "ucapan cocok" : "ucapan"}
          {items.length < total ? ` · ${formatThousands(items.length)} ditampilkan` : null}
        </p>
      ) : null}

      {query.isSuccess && items.length > 0 ? (
        isDesktop ? (
          <Card>
            <CardContent className="p-0">
              <WishTable {...listProps} />
            </CardContent>
          </Card>
        ) : (
          <WishCardList {...listProps} />
        )
      ) : null}

      {isDesktop && paged.isSuccess ? (
        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          noun="ucapan"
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
          noun="ucapan"
          hasNextPage={infinite.hasNextPage}
          loadingMore={infinite.isFetchingNextPage}
          paused={infinite.isPlaceholderData || (infinite.isFetching && !infinite.isFetchingNextPage)}
          failed={infinite.isFetchNextPageError}
          onLoadMore={() => void infinite.fetchNextPage({ cancelRefetch: false })}
        />
      ) : null}
      {isDesktop ? null : <BackToTop target={listStart} label="Kembali ke pencarian ucapan" />}

      {!readOnly && deleting ? <DeleteWishDialog scope={scope} wish={deleting} onClose={() => setDeleting(null)} /> : null}
    </div>
  );
}
