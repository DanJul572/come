"use client";

import {
  GUEST_LINK_INACTIVE_NOTICE,
  GUEST_LIMIT_REACHED_MESSAGE,
  GUEST_PAGE_SIZE_DEFAULT,
  WA_ADMIN_SENDER_NOTICE,
  WA_SEND_INACTIVE_MESSAGE,
  type GuestItem,
  type GuestRsvpFilter,
  type GuestSentFilter,
} from "@come/shared";
import { useQueryClient } from "@tanstack/react-query";
import { FileUp, MessageSquareText, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useWaLinkBuilder } from "@/features/whatsapp";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { usePageSize } from "@/shared/hooks/usePageSize";
import { formatThousands } from "@/shared/lib/format";
import { pageCountOf } from "@/shared/lib/pagination";
import { scrollToElementIfPassed } from "@/shared/lib/scroll";
import { Alert } from "@/shared/ui/alert";
import { BackToTop } from "@/shared/ui/back-to-top";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import { Card, CardContent } from "@/shared/ui/card";
import { DropdownMenu } from "@/shared/ui/dropdown-menu";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import { LoadMore } from "@/shared/ui/load-more";
import { Pagination } from "@/shared/ui/pagination";
import { Select } from "@/shared/ui/select";
import type { GuestScope } from "../api/guest.api";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { guestKeys } from "../queries/keys";
import { useSetGuestSent } from "../queries/mutations";
import { useGuests, useGuestsInfinite } from "../queries/useGuests";
import { DeleteGuestsDialog } from "./DeleteGuestsDialog";
import { GuestCardList } from "./GuestCardList";
import { GuestFormDialog } from "./GuestFormDialog";
import type { GuestSendProps } from "./GuestRowActions";
import { GuestTable } from "./GuestTable";
import { ImportCsvDialog } from "./ImportCsvDialog";

interface GuestManagerProps {
  scope: GuestScope;
  /** The customer portal of an ended invitation: list only (docs/features/08-tamu.md rule 24). */
  readOnly?: boolean;
  /** false = personal links do not open yet (rule 25), and Kirim is off (docs/features/10-whatsapp.md rule 16). */
  invitationActive: boolean;
  /** Opens the Pesan WA tab ("Ubah pesan WA"). */
  onOpenWaMessage?: () => void;
  /**
   * The customer portal on a phone (docs/features/11-portal-customer.md C5): "+ Tambah Tamu"
   * floats at the bottom right, above the tab bar (CSS variable --portal-bottom), and Import
   * CSV moves into a ⋯ menu. From 768 px the normal buttons come back.
   */
  floatingAdd?: boolean;
}

/** `short` fits three chips side by side on a 360 px phone. */
const SENT_FILTERS: { value: GuestSentFilter; label: string; short: string }[] = [
  { value: "all", label: "Semua", short: "Semua" },
  { value: "no", label: "Belum dikirim", short: "Belum" },
  { value: "yes", label: "Sudah dikirim", short: "Sudah" },
];

/** Cards loaded per step on phones; the table's rows per page are picked by the admin (usePageSize). */
const PHONE_PAGE_SIZE = GUEST_PAGE_SIZE_DEFAULT;

/**
 * The guest list of one invitation: the admin's Tamu tab now, the portal's later (fitur 11).
 * Desktop pages with numbers; phones get cards that load as they scroll (§8). Kirim opens
 * WhatsApp with the guest's message (docs/features/10-whatsapp.md).
 */
export function GuestManager({
  scope,
  readOnly = false,
  invitationActive,
  onOpenWaMessage,
  floatingAdd = false,
}: GuestManagerProps) {
  const queryClient = useQueryClient();
  const waLink = useWaLinkBuilder(scope);
  const setGuestSent = useSetGuestSent(scope);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [failedIds, setFailedIds] = useState<ReadonlySet<string>>(new Set());
  const [markError, setMarkError] = useState<string | null>(null);
  // A guest was marked since the list was last fetched: rows that left the filter go on the next change.
  const markedSinceFetch = useRef(false);
  const [search, setSearch] = useState("");
  const [sent, setSent] = useState<GuestSentFilter>("all");
  const [rsvp, setRsvp] = useState<GuestRsvpFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = usePageSize("guests", GUEST_PAGE_SIZE_DEFAULT);
  const listStart = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<GuestItem | undefined>(undefined);
  const [deleting, setDeleting] = useState<GuestItem[] | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const q = useDebouncedValue(search.trim(), 300);
  // The admin sidebar takes ~230 px: below 1024 px the table gets too narrow, so cards are used.
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const paged = useGuests(scope, { q, sent, rsvp, page, pageSize }, isDesktop);
  const infinite = useGuestsInfinite(scope, { q, sent, rsvp, pageSize: PHONE_PAGE_SIZE }, !isDesktop);
  const query = isDesktop ? paged : infinite;
  const first = isDesktop ? paged.data : infinite.data?.pages[0];
  const items = (isDesktop ? paged.data?.items : infinite.data?.pages.flatMap((p) => p.items)) ?? [];
  const total = first?.total ?? 0;
  const pageCount = pageCountOf(total, pageSize);
  const counts = first?.counts;
  const atLimit = !!first && first.counts.total >= first.limit;
  const filtered = q.length >= 2 || sent !== "all" || rsvp !== "all";
  const selectedItems = items.filter((guest) => selected.has(guest.id));

  // Deleting the last guests of the last page: go back to the page that still exists.
  const emptyPage = isDesktop && paged.isSuccess && paged.data.items.length === 0 && page > 1;
  useEffect(() => {
    if (emptyPage) setPage(pageCount);
  }, [emptyPage, pageCount]);

  // docs/features/10-whatsapp.md rule 19: marking only patches the rows in place. When the
  // filter, search or page changes, the lists are fetched again and the highlight goes.
  useEffect(() => {
    setHighlightId(null);
    if (markedSinceFetch.current) {
      markedSinceFetch.current = false;
      void queryClient.invalidateQueries({ queryKey: guestKeys.scope(scope) });
    }
  }, [q, sent, rsvp, page, queryClient, scope]);

  function markSent(guest: GuestItem, value: boolean, viaKirim: boolean) {
    setMarkError(null);
    setGuestSent.mutate(
      { guest, sent: value },
      {
        onSuccess: () => {
          markedSinceFetch.current = true;
          setFailedIds((current) => withoutId(current, guest.id));
        },
        onError: (error) => {
          // After Kirim, WhatsApp is open already: say so on the row (rule 12).
          if (viaKirim) setFailedIds((current) => new Set(current).add(guest.id));
          else setMarkError(error.message);
        },
      },
    );
  }

  const send: GuestSendProps = {
    buildHref: waLink.build,
    disabledReason: !invitationActive
      ? WA_SEND_INACTIVE_MESSAGE
      : waLink.isError
        ? "Pesan WA gagal dimuat. Muat ulang halaman."
        : null,
    // Rule 20: the next guest below that has not been sent to yet.
    onSend: (guest) => {
      const index = items.findIndex((item) => item.id === guest.id);
      setHighlightId(items.slice(index + 1).find((item) => !item.sentAt)?.id ?? null);
      markSent(guest, true, true);
    },
    onMark: (guest, value) => markSent(guest, value, false),
    highlightId,
    failedIds,
  };

  function resetView() {
    setPage(1);
    setSelected(new Set());
  }

  function changePage(next: number) {
    setPage(next);
    setSelected(new Set());
    scrollToElementIfPassed(listStart.current);
  }

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function openForm(guest?: GuestItem) {
    setEditing(guest);
    setFormOpen(true);
  }

  const listProps = {
    items,
    readOnly,
    selected,
    onToggle: toggle,
    onToggleAll: (checked: boolean) => setSelected(checked ? new Set(items.map((guest) => guest.id)) : new Set()),
    onEdit: (guest: GuestItem) => openForm(guest),
    onDelete: (guest: GuestItem) => setDeleting([guest]),
    send,
  };

  const sentCount = counts?.sent ?? 0;
  const guestCount = counts?.total ?? 0;
  const filterCount: Record<GuestSentFilter, number | null> = counts
    ? { all: guestCount, no: guestCount - sentCount, yes: sentCount }
    : { all: null, no: null, yes: null };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SendProgress sent={sentCount} total={counts ? guestCount : null} />
        {readOnly ? null : (
          <div className={cn("flex flex-wrap gap-2", floatingAdd && "max-md:hidden")}>
            <Button variant="outline" onClick={() => setImportOpen(true)} disabled={atLimit}>
              <FileUp />
              Import CSV
            </Button>
            <Button onClick={() => openForm()} disabled={atLimit}>
              <Plus />
              Tambah Tamu
            </Button>
          </div>
        )}
        {!readOnly && floatingAdd ? (
          <div className="md:hidden">
            <DropdownMenu
              label="Aksi daftar tamu"
              triggerClassName="size-11"
              items={[
                { label: "Import CSV", icon: FileUp, onSelect: () => setImportOpen(true), disabled: atLimit },
                ...(onOpenWaMessage ? [{ label: "Ubah pesan WA", icon: MessageSquareText, onSelect: onOpenWaMessage }] : []),
              ]}
            />
          </div>
        ) : null}
      </div>

      {atLimit && !readOnly ? <p className="text-sm text-amber-700">{GUEST_LIMIT_REACHED_MESSAGE}.</p> : null}
      {invitationActive ? null : (
        <p className="rounded-md border border-amber-500/40 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {GUEST_LINK_INACTIVE_NOTICE} Tombol Kirim aktif setelah undangan aktif.
        </p>
      )}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 text-sm text-muted-foreground">
        {scope.kind === "admin" ? <p>{WA_ADMIN_SENDER_NOTICE}</p> : <p>Kirim membuka WhatsApp dengan pesan untuk tamu itu.</p>}
        {onOpenWaMessage ? (
          <button
            type="button"
            className={cn("underline hover:text-foreground", floatingAdd && "max-md:hidden")}
            onClick={onOpenWaMessage}
          >
            Ubah pesan WA
          </button>
        ) : null}
      </div>
      {markError ? <Alert variant="error">{markError}</Alert> : null}

      <div
        ref={listStart}
        className="flex scroll-mt-[calc(var(--portal-top,0px)+1rem)] flex-col gap-3 lg:flex-row lg:items-end"
      >
        <div className="space-y-1.5 lg:flex-1">
          <Label htmlFor="guest-search" className="sr-only lg:not-sr-only">
            Cari
          </Label>
          <Input
            id="guest-search"
            type="search"
            placeholder="Cari nama atau nomor WA"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              resetView();
            }}
          />
        </div>
        <div
          role="radiogroup"
          aria-label="Status kirim"
          className="flex gap-2 overflow-x-auto [scrollbar-width:none]"
        >
          {SENT_FILTERS.map((filter) => {
            const checked = sent === filter.value;
            const count = filterCount[filter.value];
            return (
              <button
                key={filter.value}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => {
                  setSent(filter.value);
                  resetView();
                }}
                className={cn(
                  "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium whitespace-nowrap outline-none max-sm:flex-1 max-sm:justify-center lg:h-9",
                  "focus-visible:ring-2 focus-visible:ring-ring",
                  checked ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted",
                )}
              >
                <span className="sm:hidden">{filter.short}</span>
                <span className="max-sm:hidden">{filter.label}</span>
                {count !== null ? (
                  <span className={cn("tabular-nums", checked ? "opacity-80" : "text-muted-foreground")}>
                    {formatThousands(count)}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
        <div className="space-y-1.5 lg:w-48">
          <Label htmlFor="guest-rsvp" className="sr-only lg:not-sr-only">
            RSVP
          </Label>
          <Select
            id="guest-rsvp"
            value={rsvp}
            onChange={(event) => {
              setRsvp(event.target.value as GuestRsvpFilter);
              resetView();
            }}
          >
            <option value="all">RSVP: semua</option>
            <option value="responded">Sudah merespons</option>
            <option value="none">Belum merespons</option>
          </Select>
        </div>
      </div>

      {!readOnly && selectedItems.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted/50 px-3 py-2 text-sm">
          <span>{formatThousands(selectedItems.length)} tamu dipilih</span>
          <div className="flex gap-2">
            <Button variant="ghost" className="h-8 px-3" onClick={() => setSelected(new Set())}>
              Batal pilih
            </Button>
            <Button
              variant="outline"
              className="h-8 px-3 text-destructive"
              onClick={() => setDeleting(selectedItems)}
            >
              Hapus yang dipilih
            </Button>
          </div>
        </div>
      ) : null}

      {query.isPending ? <p className="text-sm text-muted-foreground">Memuat…</p> : null}
      {query.isError ? <LoadError message={query.error.message} onRetry={() => void query.refetch()} /> : null}

      {query.isSuccess && items.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            {filtered
              ? "Tidak ada tamu yang cocok dengan pencarian atau filter."
              : readOnly
                ? "Belum ada tamu."
                : "Belum ada tamu. Tambahkan satu per satu dengan Tambah Tamu, atau sekaligus dengan Import CSV."}
          </CardContent>
        </Card>
      ) : null}

      {!isDesktop && infinite.isSuccess && items.length > 0 ? (
        <ListCount total={total} loaded={items.length} filtered={filtered} />
      ) : null}

      {query.isSuccess && items.length > 0 ? (
        isDesktop ? (
          <Card>
            <CardContent className="p-0">
              <GuestTable {...listProps} />
            </CardContent>
          </Card>
        ) : (
          <GuestCardList {...listProps} large={floatingAdd} />
        )
      ) : null}

      {isDesktop && paged.isSuccess ? (
        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          noun="tamu"
          onPageChange={changePage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            resetView();
          }}
        />
      ) : null}

      {!isDesktop && infinite.isSuccess && items.length > 0 ? (
        <LoadMore
          loaded={items.length}
          total={total}
          noun="tamu"
          hasNextPage={infinite.hasNextPage}
          loadingMore={infinite.isFetchingNextPage}
          paused={infinite.isPlaceholderData || (infinite.isFetching && !infinite.isFetchingNextPage)}
          failed={infinite.isFetchNextPageError}
          onLoadMore={() => void infinite.fetchNextPage({ cancelRefetch: false })}
        />
      ) : null}
      {isDesktop ? null : <BackToTop target={listStart} label="Kembali ke pencarian tamu" />}

      {/* Room under the last card, so the floating button never covers its Kirim. */}
      {!readOnly && floatingAdd ? <div aria-hidden="true" className="h-16 md:hidden" /> : null}
      {!readOnly && floatingAdd ? (
        <Button
          onClick={() => openForm()}
          disabled={atLimit}
          className="fixed right-4 bottom-[calc(var(--portal-bottom,0px)+1rem)] z-20 h-14 rounded-full px-5 text-base shadow-lg md:hidden"
        >
          <Plus className="size-5" />
          Tambah Tamu
        </Button>
      ) : null}

      {readOnly ? null : (
        <>
          <GuestFormDialog scope={scope} open={formOpen} onClose={() => setFormOpen(false)} guest={editing} />
          <ImportCsvDialog scope={scope} open={importOpen} onClose={() => setImportOpen(false)} />
          {deleting ? (
            <DeleteGuestsDialog
              scope={scope}
              guests={deleting}
              onClose={() => setDeleting(null)}
              onDeleted={() => {
                setDeleting(null);
                setSelected(new Set());
              }}
            />
          ) : null}
        </>
      )}
    </div>
  );
}

/** Phones (docs/00-kuesioner-pagination.md C3): how much of the list is on screen, above the cards. */
function ListCount({ total, loaded, filtered }: { total: number; loaded: number; filtered: boolean }) {
  return (
    <p className="text-sm text-muted-foreground tabular-nums">
      {formatThousands(total)} {filtered ? "tamu cocok" : "tamu"}
      {loaded < total ? ` · ${formatThousands(loaded)} ditampilkan` : null}
    </p>
  );
}

function withoutId(ids: ReadonlySet<string>, id: string): ReadonlySet<string> {
  if (!ids.has(id)) return ids;
  const next = new Set(ids);
  next.delete(id);
  return next;
}

/** "45 dari 120 tamu sudah dikirim" with a bar: the customer's to-do at a glance (§C5). */
function SendProgress({ sent, total }: { sent: number; total: number | null }) {
  if (total === null) return <p className="text-sm text-muted-foreground"> </p>;
  const percent = total === 0 ? 0 : Math.round((sent / total) * 100);
  return (
    <div className="min-w-0 flex-1 space-y-1.5 sm:max-w-sm" aria-live="polite">
      <p className="text-sm">
        <strong className="tabular-nums">{formatThousands(sent)}</strong>
        <span className="text-muted-foreground">
          {" "}
          dari {formatThousands(total)} tamu sudah dikirim
        </span>
      </p>
      <div
        role="progressbar"
        aria-label="Undangan terkirim"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-green-600 transition-[width]" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
