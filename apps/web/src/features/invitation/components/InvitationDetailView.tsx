"use client";

import { ORDER_STATUS_LABELS, toWibDate } from "@come/shared";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { GuestManager, useLatestGuest, type GuestScope } from "@/features/guest";
import { PaymentTab } from "@/features/payment";
import { RsvpManager, type RsvpScope } from "@/features/rsvp";
import { WishManager, type WishScope } from "@/features/wish";
import { PublicLinkTools, WaMessageEditor, useRefreshWaMessage } from "@/features/whatsapp";
import { formatDateTime, formatDay } from "@/shared/lib/format";
import { isApiError } from "@/shared/lib/http";
import { cn } from "@/shared/lib/utils";
import { Alert } from "@/shared/ui/alert";
import { Badge } from "@/shared/ui/badge";
import { buttonClassName } from "@/shared/ui/button";
import { CopyButton } from "@/shared/ui/copy-button";
import { LoadError } from "@/shared/ui/load-error";
import { useUnsavedChangesGuard } from "../hooks/useUnsavedChangesGuard";
import { useInvitation } from "../queries/useInvitation";
import { CustomerAccessPanel } from "./CustomerAccessPanel";
import { DeleteInvitationCard } from "./DeleteInvitationCard";
import { SettingsForm } from "./SettingsForm";
import { StatusActions } from "./StatusActions";
import { StatusBadge } from "@/shared/ui/status-badge";
import { UnsavedChangesDialog } from "./UnsavedChangesDialog";
import { ContentEditor } from "./editor/ContentEditor";

const TABS = [
  { key: "konten", label: "Konten" },
  { key: "pengaturan", label: "Pengaturan" },
  { key: "tamu", label: "Tamu" },
  { key: "pesan-wa", label: "Pesan WA" },
  { key: "rsvp", label: "RSVP" },
  { key: "ucapan", label: "Ucapan" },
  { key: "pembayaran", label: "Pembayaran" },
  { key: "akses", label: "Akses Customer" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

function isTabKey(value: string | undefined): value is TabKey {
  return TABS.some((item) => item.key === value);
}

interface InvitationDetailViewProps {
  id: string;
  /** `?tab=` of the address, e.g. "pembayaran" from the dashboard (fitur 13 rule 11). Unknown → Konten. */
  initialTab?: string;
}

/** /admin/undangan/[id] (§8): header with status and actions, and the tabs. */
export function InvitationDetailView({ id, initialTab }: InvitationDetailViewProps) {
  const invitation = useInvitation(id);
  const [tab, setTab] = useState<TabKey>(isTabKey(initialTab) ? initialTab : "konten");
  const [contentDirty, setContentDirty] = useState(false);
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [waMessageDirty, setWaMessageDirty] = useState(false);
  const [fullCheckRequest, setFullCheckRequest] = useState(0);
  const guard = useUnsavedChangesGuard(contentDirty || settingsDirty || waMessageDirty);
  const guestScope = useMemo<GuestScope>(() => ({ kind: "admin", invitationId: id }), [id]);
  const rsvpScope = useMemo<RsvpScope>(() => ({ kind: "admin", invitationId: id }), [id]);
  const wishScope = useMemo<WishScope>(() => ({ kind: "admin", invitationId: id }), [id]);
  const refreshWaMessage = useRefreshWaMessage(guestScope);
  const { refetch } = invitation;
  // A content save can change the title or date used by the WhatsApp message (fitur 10).
  const reload = useCallback(async () => {
    void refreshWaMessage();
    return (await refetch()).data;
  }, [refetch, refreshWaMessage]);
  const openWaMessage = useCallback(() => setTab("pesan-wa"), []);
  // A payment changes paymentCount (the "no payment yet" notice, fitur 12 rule 10).
  const refreshPayments = useCallback(() => void refetch(), [refetch]);

  /** From the failed-activation dialog: open the tab, and mark what is missing in Konten. */
  const fixActivationProblems = useCallback((target: "konten" | "pengaturan" | "pembayaran") => {
    setTab(target);
    if (target === "konten") setFullCheckRequest((count) => count + 1);
  }, []);

  if (invitation.isPending) return <p className="text-sm text-muted-foreground">Memuat…</p>;
  if (isApiError(invitation.error, 404)) {
    return (
      <div className="space-y-4">
        <BackLink />
        <p className="text-sm text-muted-foreground">Undangan tidak ditemukan.</p>
      </div>
    );
  }
  if (invitation.isError) {
    return <LoadError message={invitation.error.message} onRetry={() => void invitation.refetch()} />;
  }

  const data = invitation.data;
  if (data.isDemo) {
    return (
      <div className="space-y-4">
        <BackLink />
        <p className="text-sm text-muted-foreground">
          Ini undangan demo kategori {data.categoryLabel}. Undangan demo diedit dari halaman{" "}
          <Link href="/admin/kategori" className="underline">
            Kategori
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <BackLink />

      <header className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold">
                {data.title || <span className="text-muted-foreground italic">Belum ada judul</span>}
              </h1>
              <StatusBadge status={data.effectiveStatus} />
              {/* Fitur 16 rule 22. */}
              {data.source === "ONLINE" ? (
                <Badge className="border-transparent bg-sky-100 text-sky-800">Dibeli online</Badge>
              ) : null}
            </div>
            <p className="text-sm text-muted-foreground">
              <span className="font-mono">/{data.slug}</span> · {data.categoryLabel} · {data.templateName}
              {data.endsAt ? ` · berakhir ${formatDay(toWibDate(data.endsAt))}` : ""}
            </p>
            {/* Fitur 15 rule 4: the last save of content or settings came from the portal. */}
            {data.updatedVia === "PORTAL" ? (
              <p className="text-sm text-muted-foreground">Terakhir diubah customer, {formatDateTime(data.updatedAt)}</p>
            ) : null}
            {data.order ? (
              <p className="text-sm text-muted-foreground">
                Pesanan <span className="font-mono">{data.order.code}</span> · {ORDER_STATUS_LABELS[data.order.status]}
                {data.order.paidAt ? `, ${formatDateTime(data.order.paidAt)}` : ""}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-start gap-2">
            {data.previewUrl ? (
              <a
                href={data.previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClassName({ variant: "outline" })}
              >
                Buka Preview
              </a>
            ) : null}
            {data.publicUrl && data.effectiveStatus === "AKTIF" ? (
              <a
                href={data.publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClassName({ variant: "outline" })}
              >
                Buka Undangan
              </a>
            ) : null}
            {data.publicUrl ? <CopyButton text={data.publicUrl} label="Salin Link Undangan" /> : null}
            <StatusActions
              invitation={data}
              hasUnsavedContent={contentDirty}
              onGoToTab={fixActivationProblems}
            />
          </div>
        </div>

        {data.templateAvailable ? null : (
          <Alert variant="error">
            Template {data.templateName} sudah dihapus dari kode, sehingga undangan ini tidak bisa ditampilkan. Ganti
            template di tab Pengaturan.
          </Alert>
        )}
        {/* Fitur 12 rule 10: ever activated, but no payment recorded. */}
        {data.activatedAt !== null && data.paymentCount === 0 ? (
          <p className="text-sm text-amber-700">
            Belum ada catatan pembayaran.{" "}
            <button
              type="button"
              className="font-medium underline underline-offset-2 hover:text-amber-900"
              onClick={() => setTab("pembayaran")}
            >
              Catat sekarang
            </button>
          </p>
        ) : null}
        {/* Fitur 16 rule 16: refunded in Midtrans; the invitation is not closed by itself. */}
        {data.order?.status === "REFUNDED" ? (
          <Alert variant="warning">
            Pembayaran pesanan online ini sudah dikembalikan (refund). Nonaktifkan undangan jika tidak boleh dipakai lagi.
          </Alert>
        ) : null}
        {data.source === "ONLINE" && data.effectiveStatus === "DRAF" ? (
          <p className="text-sm text-muted-foreground">
            Sudah dibayar online. Customer sedang menyiapkan isi dan akan menerbitkannya sendiri dari halaman kelola.
          </p>
        ) : null}
        {data.effectiveStatus === "BERAKHIR" ? (
          <Alert variant="warning">
            Undangan sudah berakhir. Ubah tanggal berakhir ke masa depan di tab Pengaturan untuk mengaktifkannya kembali.
          </Alert>
        ) : null}
      </header>

      <div role="tablist" aria-label="Bagian undangan" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            id={`tab-${item.key}`}
            aria-selected={tab === item.key}
            aria-controls={`panel-${item.key}`}
            onClick={() => setTab(item.key)}
            className={cn(
              "border-b-2 px-4 py-2 text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring",
              tab === item.key
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
            {(item.key === "konten" && contentDirty) ||
            (item.key === "pengaturan" && settingsDirty) ||
            (item.key === "pesan-wa" && waMessageDirty) ? (
              <span className="ml-1.5 text-amber-600" title="Ada perubahan yang belum disimpan">
                ●<span className="sr-only"> (belum disimpan)</span>
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {/* Konten and Pengaturan stay mounted while hidden, so switching tabs keeps unsaved edits. */}
      <div role="tabpanel" id="panel-konten" aria-labelledby="tab-konten" hidden={tab !== "konten"}>
        <ContentEditor
          invitation={data}
          fullCheckRequest={fullCheckRequest}
          onDirtyChange={setContentDirty}
          onReload={reload}
        />
      </div>
      <div role="tabpanel" id="panel-pengaturan" aria-labelledby="tab-pengaturan" hidden={tab !== "pengaturan"}>
        <div className="space-y-6">
          <SettingsForm invitation={data} onReload={reload} onDirtyChange={setSettingsDirty} />
          <DeleteInvitationCard invitation={data} />
        </div>
      </div>
      {/* Every guest action saves at once, so the tab can unmount when hidden (no ● marker). */}
      {tab === "tamu" ? (
        <div role="tabpanel" id="panel-tamu" aria-labelledby="tab-tamu">
          <GuestManager
            scope={guestScope}
            invitationActive={data.effectiveStatus === "AKTIF"}
            onOpenWaMessage={openWaMessage}
          />
        </div>
      ) : null}
      {/* Stays mounted while hidden, like Konten: switching tabs keeps an unsaved message. */}
      <div role="tabpanel" id="panel-pesan-wa" aria-labelledby="tab-pesan-wa" hidden={tab !== "pesan-wa"}>
        <WaMessagePanel
          scope={guestScope}
          publicUrl={data.publicUrl}
          invitationActive={data.effectiveStatus === "AKTIF"}
          onDirtyChange={setWaMessageDirty}
        />
      </div>
      {tab === "rsvp" ? (
        <div role="tabpanel" id="panel-rsvp" aria-labelledby="tab-rsvp">
          <RsvpManager scope={rsvpScope} canDelete />
        </div>
      ) : null}
      {tab === "ucapan" ? (
        <div role="tabpanel" id="panel-ucapan" aria-labelledby="tab-ucapan">
          <WishManager scope={wishScope} />
        </div>
      ) : null}
      {tab === "pembayaran" ? (
        <div role="tabpanel" id="panel-pembayaran" aria-labelledby="tab-pembayaran">
          <PaymentTab invitationId={data.id} onChanged={refreshPayments} />
        </div>
      ) : null}
      {tab === "akses" ? (
        <div role="tabpanel" id="panel-akses" aria-labelledby="tab-akses">
          <CustomerAccessPanel invitation={data} />
        </div>
      ) : null}

      <UnsavedChangesDialog guard={guard} />
    </div>
  );
}

interface WaMessagePanelProps {
  scope: GuestScope;
  publicUrl: string | null;
  invitationActive: boolean;
  onDirtyChange: (dirty: boolean) => void;
}

/** Tab Pesan WA (docs/features/10-whatsapp.md §8): the editor, previewed with the newest guest, and Link Umum. */
function WaMessagePanel({ scope, publicUrl, invitationActive, onDirtyChange }: WaMessagePanelProps) {
  const latestGuest = useLatestGuest(scope);
  return (
    <div className="space-y-6">
      <WaMessageEditor
        scope={scope}
        previewGuest={latestGuest && { name: latestGuest.name, link: latestGuest.link }}
        publicUrl={publicUrl}
        onDirtyChange={onDirtyChange}
      />
      {publicUrl ? <PublicLinkTools publicUrl={publicUrl} invitationActive={invitationActive} /> : null}
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/admin/undangan" className="text-sm text-muted-foreground hover:text-foreground">
      ← Kembali ke daftar undangan
    </Link>
  );
}
