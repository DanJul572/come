"use client";

import {
  ORDER_PAGE_SIZE_DEFAULT,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  formatPhone,
  type OrderStatus,
} from "@come/shared";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { usePageSize } from "@/shared/hooks/usePageSize";
import { formatDateTime, formatRupiah } from "@/shared/lib/format";
import { pageCountOf, parsePageParam } from "@/shared/lib/pagination";
import { scrollToElementIfPassed } from "@/shared/lib/scroll";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Card, CardContent } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import { Pagination } from "@/shared/ui/pagination";
import { Select } from "@/shared/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { useAdminOrders } from "../queries/useAdminOrders";

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  PAID: "bg-green-100 text-green-800",
  EXPIRED: "bg-muted text-muted-foreground",
  FAILED: "bg-red-100 text-red-800",
  CANCELLED: "bg-muted text-muted-foreground",
  REFUNDED: "bg-purple-100 text-purple-800",
};

function isOrderStatus(value: string | null): value is OrderStatus {
  return ORDER_STATUSES.some((status) => status === value);
}

type UrlChanges = Partial<Record<"status" | "q" | "page", string | number | null>>;

/** Filters in the address, without a new history entry (like the invitation list). */
function updateUrl(changes: UrlChanges) {
  const params = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === "" || (key === "page" && value === 1)) params.delete(key);
    else params.set(key, String(value));
  }
  const query = params.toString();
  window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
}

/**
 * /admin/pesanan (docs/features/16-pemesanan-online.md rule 21): every online order with
 * status filter, search and paging. View only: payments are handled by Midtrans.
 */
export function OrderTable() {
  const searchParams = useSearchParams();
  const statusParam = searchParams.get("status");
  const status: OrderStatus | "" = isOrderStatus(statusParam) ? statusParam : "";
  const urlQ = searchParams.get("q") ?? "";
  const page = parsePageParam(searchParams.get("page"));
  const [pageSize, setPageSize] = usePageSize("orders", ORDER_PAGE_SIZE_DEFAULT);
  const [search, setSearch] = useState(urlQ);
  const q = useDebouncedValue(search.trim(), 300);
  const listStart = useRef<HTMLDivElement>(null);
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

  const orders = useAdminOrders({ status: status || undefined, q: urlQ || undefined, page, pageSize });
  const total = orders.data?.total ?? 0;
  const pageCount = pageCountOf(total, pageSize);
  const emptyPage = orders.isSuccess && !orders.isPlaceholderData && orders.data.items.length === 0 && page > 1;
  useEffect(() => {
    if (emptyPage) updateUrl({ page: pageCount });
  }, [emptyPage, pageCount]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Pesanan</h1>
        <p className="text-sm text-muted-foreground">
          Pesanan online lewat Midtrans. Undangan dibuat otomatis setelah lunas.
        </p>
      </div>

      <div ref={listStart} className="grid scroll-mt-4 gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="space-y-1.5">
          <Label htmlFor="order-search">Cari</Label>
          <Input
            id="order-search"
            type="search"
            placeholder="Kode, nama, atau nomor WA"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="order-status">Status</Label>
          <Select
            id="order-status"
            value={status}
            onChange={(event) => updateUrl({ status: event.target.value, page: null })}
          >
            <option value="">Semua status</option>
            {ORDER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {ORDER_STATUS_LABELS[value]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {orders.isPending ? <p className="text-sm text-muted-foreground">Memuat…</p> : null}
      {orders.isError ? <LoadError message={orders.error.message} onRetry={() => void orders.refetch()} /> : null}

      {orders.isSuccess && orders.data.items.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            {status || urlQ
              ? "Tidak ada pesanan yang cocok dengan filter atau pencarian."
              : "Belum ada pesanan online."}
          </CardContent>
        </Card>
      ) : null}

      {orders.isSuccess && orders.data.items.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pesanan</TableHead>
                  <TableHead>Pemesan</TableHead>
                  <TableHead>Template</TableHead>
                  <TableHead className="text-right">Nominal</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Undangan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.data.items.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <p className="font-mono text-sm">{order.code}</p>
                      <p className="text-xs text-muted-foreground">{formatDateTime(order.createdAt)}</p>
                    </TableCell>
                    <TableCell>
                      <p>{order.customerName}</p>
                      <p className="text-xs text-muted-foreground">{formatPhone(order.customerPhone)}</p>
                      {order.customerEmail ? (
                        <p className="text-xs text-muted-foreground">{order.customerEmail}</p>
                      ) : null}
                    </TableCell>
                    <TableCell>{order.templateName}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatRupiah(order.amount)}</TableCell>
                    <TableCell>
                      <Badge className={cn("border-transparent", STATUS_COLORS[order.status])}>
                        {ORDER_STATUS_LABELS[order.status]}
                      </Badge>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {order.paidAt
                          ? `${order.paymentType ?? ""} · ${formatDateTime(order.paidAt)}`
                          : order.status === "PENDING"
                            ? `batas ${formatDateTime(order.expiresAt)}`
                            : null}
                      </p>
                    </TableCell>
                    <TableCell>
                      {order.invitation ? (
                        <Link href={`/admin/undangan/${order.invitation.id}`} className="font-medium hover:underline">
                          {order.invitation.title || "Belum ada judul"}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {orders.isSuccess ? (
        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          noun="pesanan"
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
