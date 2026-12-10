"use client";

import { EFFECTIVE_STATUSES, EFFECTIVE_STATUS_LABELS, toWibDate, type EffectiveStatus } from "@come/shared";
import Link from "next/link";
import { useState } from "react";
import { useCategories } from "@/features/category";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { formatDay } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/badge";
import { Button, buttonClassName } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import { Select } from "@/shared/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { useInvitations } from "../queries/useInvitations";
import { StatusBadge } from "@/shared/ui/status-badge";

const PAGE_SIZE = 20;

/** /admin/undangan: every invitation (not the demo), with status/category filters, search and paging. */
export function InvitationTable() {
  const [status, setStatus] = useState<EffectiveStatus | "">("");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(search.trim(), 300);
  const categories = useCategories();
  const invitations = useInvitations({
    status: status || undefined,
    category: category || undefined,
    q: q || undefined,
    page,
    pageSize: PAGE_SIZE,
  });

  const total = invitations.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = status !== "" || category !== "" || q !== "";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">Undangan</h1>
          <p className="text-sm text-muted-foreground">Semua undangan customer. Undangan demo diedit dari halaman Kategori.</p>
        </div>
        <Link href="/admin/undangan/baru" className={buttonClassName()}>
          Buat Undangan
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_12rem]">
        <div className="space-y-1.5">
          <Label htmlFor="invitation-search">Cari</Label>
          <Input
            id="invitation-search"
            type="search"
            placeholder="Judul, slug, atau nama pemesan"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="invitation-status">Status</Label>
          <Select
            id="invitation-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as EffectiveStatus | "");
              setPage(1);
            }}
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
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
          >
            <option value="">Semua kategori</option>
            {categories.data?.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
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

      {invitations.isSuccess && total > PAGE_SIZE ? (
        <nav aria-label="Halaman" className="flex items-center justify-between gap-4 text-sm">
          <p className="text-muted-foreground">
            Halaman {page} dari {pageCount} · {total} undangan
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
    </div>
  );
}
