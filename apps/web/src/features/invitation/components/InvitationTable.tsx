"use client";

import {
  EFFECTIVE_STATUSES,
  EFFECTIVE_STATUS_LABELS,
  INVITATION_PAGE_SIZE_DEFAULT,
  toWibDate,
  type EffectiveStatus,
  type InvitationSource,
} from "@come/shared";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCategories } from "@/features/category";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { usePageSize } from "@/shared/hooks/usePageSize";
import { formatDay } from "@/shared/lib/format";
import { pageCountOf, parsePageParam } from "@/shared/lib/pagination";
import { scrollToElementIfPassed } from "@/shared/lib/scroll";
import { Badge } from "@/shared/ui/badge";
import { buttonClassName } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import { Pagination } from "@/shared/ui/pagination";
import { Select } from "@/shared/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { useInvitations } from "../queries/useInvitations";
import { StatusBadge } from "@/shared/ui/status-badge";

type UrlChanges = Partial<Record<"status" | "category" | "source" | "q" | "page", string | number | null>>;

const SOURCE_LABELS: Record<InvitationSource, string> = { ADMIN: "Lewat admin", ONLINE: "Dibeli online" };

function isInvitationSource(value: string | null): value is InvitationSource {
  return value === "ADMIN" || value === "ONLINE";
}

function isEffectiveStatus(value: string | null): value is EffectiveStatus {
  return (EFFECTIVE_STATUSES as readonly string[]).includes(value ?? "");
}

/**
 * Writes the filters into the address (`?page=3&status=AKTIF&q=andi`) without a new history
 * entry, so Back from an invitation returns to the same page (docs/00-kuesioner-pagination.md B4).
 * Next.js picks up history.replaceState in useSearchParams, but only for a state that is not its
 * own: passing window.history.state along would make it ignore the change.
 */
function updateUrl(changes: UrlChanges) {
  const params = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === "" || (key === "page" && value === 1)) params.delete(key);
    else params.set(key, String(value));
  }
  const query = params.toString();
  window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
}

/** /admin/undangan: every invitation (not the demo), with status/category filters, search and paging. */
export function InvitationTable() {
  const searchParams = useSearchParams();
  const statusParam = searchParams.get("status");
  const status: EffectiveStatus | "" = isEffectiveStatus(statusParam) ? statusParam : "";
  const category = searchParams.get("category") ?? "";
  const sourceParam = searchParams.get("source");
  const source: InvitationSource | "" = isInvitationSource(sourceParam) ? sourceParam : "";
  const urlQ = searchParams.get("q") ?? "";
  const page = parsePageParam(searchParams.get("page"));
  const [pageSize, setPageSize] = usePageSize("invitations", INVITATION_PAGE_SIZE_DEFAULT);
  const [search, setSearch] = useState(urlQ);
  const q = useDebouncedValue(search.trim(), 300);
  const listStart = useRef<HTMLDivElement>(null);
  // The q this component last wrote, to tell its own URL changes from a click on "Undangan" in the sidebar.
  const writtenQ = useRef(urlQ);

  useEffect(() => {
    if (q === writtenQ.current) return;
    writtenQ.current = q;
    updateUrl({ q, page: null });
  }, [q]);
  useEffect(() => {
    if (urlQ === writtenQ.current) return;
    writtenQ.current = urlQ;
    setSearch(urlQ);
  }, [urlQ]);

  const categories = useCategories();
  const invitations = useInvitations({
    status: status || undefined,
    category: category || undefined,
    source: source || undefined,
    q: urlQ || undefined,
    page,
    pageSize,
  });

  const total = invitations.data?.total ?? 0;
  const pageCount = pageCountOf(total, pageSize);
  const filtered = status !== "" || category !== "" || source !== "" || urlQ !== "";

  // A page past the end (an old link, fewer invitations now): go to the last page that exists.
  const emptyPage = invitations.isSuccess && !invitations.isPlaceholderData && invitations.data.items.length === 0 && page > 1;
  useEffect(() => {
    if (emptyPage) updateUrl({ page: pageCount });
  }, [emptyPage, pageCount]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">Undangan</h1>
          <p className="text-sm text-muted-foreground">Semua undangan customer. Undangan demo diedit dari halaman Kategori.</p>
        </div>
        <Link href="/admin/undangan/baru" className={buttonClassName()}>
          <Plus />
          Buat Undangan
        </Link>
      </div>

      <div ref={listStart} className="grid scroll-mt-4 gap-3 sm:grid-cols-3 lg:grid-cols-[minmax(0,1fr)_11rem_11rem_11rem]">
        <div className="space-y-1.5 sm:col-span-3 lg:col-span-1">
          <Label htmlFor="invitation-search">Cari</Label>
          <Input
            id="invitation-search"
            type="search"
            placeholder="Judul, slug, atau nama pemesan"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="invitation-status">Status</Label>
          <Select
            id="invitation-status"
            value={status}
            onChange={(event) => updateUrl({ status: event.target.value, page: null })}
          >
            <option value="">Semua status</option>
            {EFFECTIVE_STATUSES.map((value) => (
              <option key={value} value={value}>
                {EFFECTIVE_STATUS_LABELS[value]}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="invitation-category">Kategori</Label>
          <Select
            id="invitation-category"
            value={category}
            onChange={(event) => updateUrl({ category: event.target.value, page: null })}
          >
            <option value="">Semua kategori</option>
            {categories.data?.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="invitation-source">Sumber</Label>
          <Select
            id="invitation-source"
            value={source}
            onChange={(event) => updateUrl({ source: event.target.value, page: null })}
          >
            <option value="">Semua sumber</option>
            {(["ADMIN", "ONLINE"] as const).map((value) => (
              <option key={value} value={value}>
                {SOURCE_LABELS[value]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {invitations.isPending ? <p className="text-sm text-muted-foreground">Memuat…</p> : null}
      {invitations.isError ? (
        <LoadError message={invitations.error.message} onRetry={() => void invitations.refetch()} />
      ) : null}

      {invitations.isSuccess && invitations.data.items.length === 0 ? (
        <Card>
          <CardContent className="space-y-3 p-6 text-sm text-muted-foreground">
            {filtered ? (
              <p>Tidak ada undangan yang cocok dengan filter atau pencarian.</p>
            ) : (
              <>
                <p>Belum ada undangan.</p>
                <Link href="/admin/undangan/baru" className={buttonClassName({ variant: "outline" })}>
                  <Plus />
                  Buat undangan pertama
                </Link>
              </>
            )}
          </CardContent>
        </Card>
      ) : null}

      {invitations.isSuccess && invitations.data.items.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Undangan</TableHead>
                  <TableHead>Kategori / Template</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tanggal acara</TableHead>
                  <TableHead>Berakhir</TableHead>
                  <TableHead>Pemesan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invitations.data.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Link href={`/admin/undangan/${item.id}`} className="font-medium hover:underline">
                        {item.title || <span className="text-muted-foreground italic">Belum ada judul</span>}
                      </Link>
                      <p className="font-mono text-xs text-muted-foreground">/{item.slug}</p>
                      {item.source === "ONLINE" ? (
                        <Badge className="mt-1 border-transparent bg-sky-100 text-sky-800">Dibeli online</Badge>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <p>{item.categoryLabel}</p>
                      <p className="text-xs text-muted-foreground">{item.templateName}</p>
                      {item.templateAvailable ? null : (
                        <Badge className="mt-1 border-transparent bg-red-100 text-red-800">Template dihapus</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={item.effectiveStatus} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{item.eventDate ? formatDay(item.eventDate) : "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {item.endsAt ? formatDay(toWibDate(item.endsAt)) : "—"}
                    </TableCell>
                    <TableCell>{item.customerName ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {invitations.isSuccess ? (
        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          noun="undangan"
          onPageChange={(next) => {
            updateUrl({ page: next });
            scrollToElementIfPassed(listStart.current);
          }}
          onPageSizeChange={(size) => {
            setPageSize(size);
            updateUrl({ page: null });
          }}
        />
      ) : null}
    </div>
  );
}
