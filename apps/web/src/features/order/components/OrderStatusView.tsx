"use client";

import { ORDER_STATUS_LABELS, buildWaLink, type PublicOrder } from "@come/shared";
import { CheckCircle2, Clock, ExternalLink, MessageCircle, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { formatDateTime, formatRupiah } from "@/shared/lib/format";
import { isApiError } from "@/shared/lib/http";
import { Alert } from "@/shared/ui/alert";
import { CopyButton } from "@/shared/ui/copy-button";
import { useOrder, useSimulateOrder } from "../queries/useOrder";
import { useSnap } from "./useSnap";

/** Square buttons of the site theme (globals.css). */
const PRIMARY = "site-button site-button--solid w-full";
const SECONDARY = "site-button w-full";
/** Alert's amber, recolored black and white like the rest of the site. */
const NOTICE = "border-ink/40 bg-paper-deep text-ink";

/**
 * /pesanan/<token> (docs/features/16-pemesanan-online.md §8): waiting for payment with a
 * countdown, then the portal link and PIN (rule 15), or what went wrong.
 */
export function OrderStatusView({ token }: { token: string }) {
  const order = useOrder(token);

  if (order.isPending) return <Shell>{<p className="text-center text-ink-soft">Memuat pesanan…</p>}</Shell>;
  if (order.isError) {
    return (
      <Shell>
        {isApiError(order.error, 404) ? (
          <p className="text-center">Pesanan tidak ditemukan. Periksa kembali link yang kamu buka.</p>
        ) : (
          <div className="space-y-3 text-center">
            <p>{order.error.message}</p>
            <button type="button" className={SECONDARY} onClick={() => void order.refetch()}>
              Coba lagi
            </button>
          </div>
        )}
      </Shell>
    );
  }

  const data = order.data;
  return (
    <Shell>
      <Summary order={data} />
      {data.status === "PENDING" ? (
        <Pending order={data} token={token} onCheck={() => void order.refetch()} checking={order.isFetching} />
      ) : data.status === "PAID" ? (
        <Paid order={data} />
      ) : (
        <Closed order={data} />
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto max-w-md space-y-6 px-5 py-10 sm:py-14">{children}</main>;
}

function Summary({ order }: { order: PublicOrder }) {
  return (
    <section className="flex items-center gap-4 border border-ink p-4">
      {/* eslint-disable-next-line @next/next/no-img-element -- a small static thumbnail */}
      <img src={order.thumbnailUrl} alt="" className="h-20 w-14 shrink-0 border border-line object-cover" />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-ink-soft">Pesanan {order.code}</p>
        <p className="mt-0.5 truncate font-display text-xl leading-tight">{order.templateName}</p>
        <p className="text-sm font-semibold">{formatRupiah(order.amount)}</p>
        <span className="mt-2 inline-block border border-ink px-2.5 py-1 text-[0.625rem] font-semibold tracking-[0.18em] uppercase">
          {ORDER_STATUS_LABELS[order.status]}
        </span>
      </div>
    </section>
  );
}

/** "HH:MM:SS" left until `until`, updated every second; null once passed. */
function useCountdown(until: string): string | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const left = Math.max(0, Math.floor((new Date(until).getTime() - now) / 1000));
  if (left === 0) return null;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(left / 3600))}:${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}`;
}

interface PendingProps {
  order: PublicOrder;
  token: string;
  onCheck: () => void;
  checking: boolean;
}

function Pending({ order, token, onCheck, checking }: PendingProps) {
  const countdown = useCountdown(order.expiresAt);
  const snap = useSnap(useCallback(() => onCheck(), [onCheck]));
  const simulate = useSimulateOrder(token);

  return (
    <section className="space-y-4">
      <div className="border border-line px-4 py-6 text-center">
        <p className="site-label flex items-center justify-center gap-2">
          <Clock className="size-3.5" />
          Selesaikan pembayaran dalam
        </p>
        <p className="mt-3 font-display text-5xl tabular-nums">{countdown ?? "00:00:00"}</p>
        <span className="site-hairline mx-auto mt-4" aria-hidden />
        <p className="mt-3 text-xs text-ink-soft">Batas bayar {formatDateTime(order.expiresAt)}</p>
      </div>

      {snap.error ? <Alert variant="error">{snap.error}</Alert> : null}
      {order.snap ? (
        <button type="button" className={PRIMARY} disabled={snap.opening} onClick={() => void snap.pay(order.snap!)}>
          {snap.opening ? "Membuka pembayaran…" : "Bayar Sekarang"}
        </button>
      ) : null}

      {order.gateway === "mock" ? (
        <div className="space-y-3 border border-dashed border-ink/50 bg-paper-deep p-4">
          <p className="text-sm">
            <span className="font-semibold">Mode simulasi.</span> Tidak ada pembayaran sungguhan. Pilih hasil pembayaran
            untuk mencoba alurnya.
          </p>
          {simulate.error ? <Alert variant="error">{simulate.error.message}</Alert> : null}
          <div className="grid gap-2">
            <button
              type="button"
              className={PRIMARY}
              disabled={simulate.isPending}
              onClick={() => simulate.mutate("paid")}
            >
              Simulasikan lunas
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className={SECONDARY}
                disabled={simulate.isPending}
                onClick={() => simulate.mutate("failed")}
              >
                Gagal
              </button>
              <button
                type="button"
                className={SECONDARY}
                disabled={simulate.isPending}
                onClick={() => simulate.mutate("expired")}
              >
                Kedaluwarsa
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <p className="text-center text-sm text-ink-soft">
        Halaman ini diperbarui otomatis setelah pembayaran diterima.{" "}
        <button type="button" className="site-link font-medium text-ink" disabled={checking} onClick={onCheck}>
          {checking ? "Memeriksa…" : "Cek sekarang"}
        </button>
      </p>
    </section>
  );
}

function Paid({ order }: { order: PublicOrder }) {
  const access = order.access;
  if (!access) {
    return (
      <Alert variant="warning" className={NOTICE}>
        Pembayaran diterima, tetapi undangannya tidak ditemukan. Hubungi admin.
      </Alert>
    );
  }
  const message = [
    `Halaman kelola undangan saya (${order.templateName}):`,
    access.portalUrl,
    `PIN: ${access.pin}`,
    "",
    `Kode pesanan: ${order.code}`,
  ].join("\n");

  return (
    <section className="space-y-4">
      <p className="flex items-center gap-2 font-semibold">
        <CheckCircle2 className="size-5" />
        Pembayaran diterima{order.paidAt ? `, ${formatDateTime(order.paidAt)}` : ""}.
      </p>

      <div className="space-y-4 border border-ink p-5">
        <div>
          <p className="site-label text-[0.625rem]">Link halaman kelola</p>
          <p className="mt-1 font-medium break-all">{access.portalUrl}</p>
        </div>
        <div>
          <p className="site-label text-[0.625rem]">PIN</p>
          <p className="mt-1 font-mono text-3xl font-semibold tracking-[0.3em]">{access.pin}</p>
        </div>
        <CopyButton
          text={`${access.portalUrl}\nPIN: ${access.pin}`}
          label="Salin link dan PIN"
          className="h-12 w-full border-ink text-[0.6875rem] font-semibold tracking-[0.28em] uppercase hover:bg-ink hover:text-paper"
        />
      </div>

      <p className="flex gap-2 border-l-2 border-ink bg-paper-deep p-3 text-sm">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" />
        Simpan link dan PIN ini. Siapa pun yang punya keduanya bisa mengubah undangan kamu.
      </p>

      <a href={access.portalUrl} className={PRIMARY}>
        <ExternalLink className="size-5" />
        Buka Halaman Kelola
      </a>
      <a
        href={buildWaLink(order.customerPhone, message)}
        target="_blank"
        rel="noopener noreferrer"
        className={SECONDARY}
      >
        <MessageCircle className="size-5" />
        Kirim ke WhatsApp saya
      </a>
      <p className="text-center text-sm text-ink-soft">
        Langkah berikutnya: lengkapi isi undangan di halaman kelola, lalu tekan <strong>Terbitkan</strong>.
      </p>
    </section>
  );
}

const CLOSED_TEXT: Partial<Record<PublicOrder["status"], string>> = {
  EXPIRED: "Batas waktu pembayaran sudah lewat. Silakan buat pesanan baru.",
  FAILED: "Pembayaran gagal. Silakan coba pesan lagi.",
  CANCELLED: "Pembayaran dibatalkan. Silakan buat pesanan baru jika masih ingin memesan.",
  REFUNDED: "Pembayaran pesanan ini sudah dikembalikan.",
};

function Closed({ order }: { order: PublicOrder }) {
  return (
    <section className="space-y-4">
      <Alert variant="warning" className={NOTICE}>
        {CLOSED_TEXT[order.status]}
      </Alert>
      {order.status === "REFUNDED" ? null : (
        <Link href={`/pesan/${encodeURIComponent(order.templateSlug)}`} className={PRIMARY}>
          Pesan lagi
        </Link>
      )}
    </section>
  );
}
