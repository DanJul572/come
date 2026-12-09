"use client";

import {
  GUEST_LINK_INACTIVE_NOTICE,
  GUEST_LIMIT_REACHED_MESSAGE,
  GUEST_PAGE_SIZE_DEFAULT,
  type GuestItem,
  type GuestRsvpFilter,
  type GuestSentFilter,
} from "@come/shared";
import { useEffect, useState } from "react";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { formatThousands } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import { Select } from "@/shared/ui/select";
import type { GuestScope } from "../api/guest.api";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { useGuests, useGuestsInfinite } from "../queries/useGuests";
import { DeleteGuestsDialog } from "./DeleteGuestsDialog";
import { GuestCardList } from "./GuestCardList";
import { GuestFormDialog } from "./GuestFormDialog";
import { GuestTable } from "./GuestTable";
import { ImportCsvDialog } from "./ImportCsvDialog";

interface GuestManagerProps {
  scope: GuestScope;
  /** The customer portal of an ended invitation: list only (docs/features/08-tamu.md rule 24). */
  readOnly?: boolean;
  /** false = personal links do not open yet (rule 25). */
  invitationActive: boolean;
}

const PAGE_SIZE = GUEST_PAGE_SIZE_DEFAULT;

/**
 * The guest list of one invitation: the admin's Tamu tab now, the portal's later (fitur 11).
 * Desktop pages with numbers; phones get cards and "Muat lebih banyak" (§8).
 */
export function GuestManager({ scope, readOnly = false, invitationActive }: GuestManagerProps) {
  const [search, setSearch] = useState("");
  const [sent, setSent] = useState<GuestSentFilter>("all");
  const [rsvp, setRsvp] = useState<GuestRsvpFilter>("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<GuestItem | undefined>(undefined);
  const [deleting, setDeleting] = useState<GuestItem[] | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const q = useDebouncedValue(search.trim(), 300);
  // The admin sidebar takes ~230 px: below 1024 px the table gets too narrow, so cards are used.
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const paged = useGuests(scope, { q, sent, rsvp, page, pageSize: PAGE_SIZE }, isDesktop);
  const infinite = useGuestsInfinite(scope, { q, sent, rsvp, pageSize: PAGE_SIZE }, !isDesktop);
  const query = isDesktop ? paged : infinite;
  const first = isDesktop ? paged.data : infinite.data?.pages[0];
  const items = (isDesktop ? paged.data?.items : infinite.data?.pages.flatMap((p) => p.items)) ?? [];
  const total = first?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const counts = first?.counts;
  const atLimit = !!first && first.counts.total >= first.limit;
  const filtered = q.length >= 2 || sent !== "all" || rsvp !== "all";
  const selectedItems = items.filter((guest) => selected.has(guest.id));

  // Deleting the last guests of the last page: go back to the page that still exists.
  const emptyPage = isDesktop && paged.isSuccess && paged.data.items.length === 0 && page > 1;
  useEffect(() => {
    if (emptyPage) setPage(pageCount);
  }, [emptyPage, pageCount]);

  function resetView() {
    setPage(1);
    setSelected(new Set());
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
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {counts ? (
            <>
              Total <strong className="text-foreground">{formatThousands(counts.total)}</strong> tamu ·{" "}
              {formatThousands(counts.sent)} sudah dikirim
            </>
          ) : (
            " "
          )}
        </p>
        {readOnly ? null : (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)} disabled={atLimit}>
              Import CSV
            </Button>
            <Button onClick={() => openForm()} disabled={atLimit}>
              Tambah Tamu
            </Button>
          </div>
        )}
      </div>

      {atLimit && !readOnly ? <p className="text-sm text-amber-700">{GUEST_LIMIT_REACHED_MESSAGE}.</p> : null}
      {invitationActive ? null : (
        <p className="rounded-md border border-amber-500/40 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {GUEST_LINK_INACTIVE_NOTICE}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem_11rem]">
        <div className="space-y-1.5">
          <Label htmlFor="guest-search">Cari</Label>
          <Input
            id="guest-search"
            type="search"
            placeholder="Nama atau nomor WA"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              resetView();
            }}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="guest-sent">Status kirim</Label>
          <Select
            id="guest-sent"
            value={sent}
            onChange={(event) => {
              setSent(event.target.value as GuestSentFilter);
              resetView();
            }}
          >
            <option value="all">Semua</option>
            <option value="no">Belum dikirim</option>
            <option value="yes">Sudah dikirim</option>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="guest-rsvp">RSVP</Label>
          <Select
            id="guest-rsvp"
            value={rsvp}
            onChange={(event) => {
              setRsvp(event.target.value as GuestRsvpFilter);
              resetView();
            }}
          >
            <option value="all">Semua</option>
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

      {query.isSuccess && items.length > 0 ? (
        isDesktop ? (
          <Card>
            <CardContent className="p-0">
              <GuestTable {...listProps} />
            </CardContent>
          </Card>
        ) : (
          <GuestCardList {...listProps} />
        )
      ) : null}

      {isDesktop && paged.isSuccess && total > PAGE_SIZE ? (
        <nav aria-label="Halaman" className="flex items-center justify-between gap-4 text-sm">
          <p className="text-muted-foreground">
            Halaman {page} dari {pageCount} · {formatThousands(total)} tamu
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={page <= 1}
              onClick={() => {
                setPage(page - 1);
                setSelected(new Set());
              }}
            >
              Sebelumnya
            </Button>
            <Button
              variant="outline"
              disabled={page >= pageCount}
              onClick={() => {
                setPage(page + 1);
                setSelected(new Set());
              }}
            >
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
