"use client";

import type { InvitationActivation, InvitationDetail } from "@come/shared";
import { useCategory } from "@/features/category";
import { isApiError } from "@/shared/lib/http";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { CopyButton } from "@/shared/ui/copy-button";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import { buildCustomerAccessMessage } from "../lib/access-message";
import { groupIssues } from "../lib/issues";

interface ActivationDialogProps {
  invitation: InvitationDetail;
  /** The activation request; the dialog is open while it is pending, failed or succeeded. */
  mutation: {
    isIdle: boolean;
    isPending: boolean;
    error: Error | null;
    data: InvitationActivation | undefined;
    reset: () => void;
  };
  /** Opens the tab where a problem can be fixed, or Pembayaran (fitur 12 rule 10). */
  onGoToTab: (tab: "konten" | "pengaturan" | "pembayaran") => void;
}

/**
 * Result of "Aktifkan" (§4.3): what is still missing, per section; or the links and
 * PIN to send to the customer, with "Salin Semua".
 */
export function ActivationDialog({ invitation, mutation, onGoToTab }: ActivationDialogProps) {
  const category = useCategory(invitation.categoryCode);
  const close = () => mutation.reset();
  const result = mutation.data;

  if (mutation.isIdle) return null;

  if (result) {
    const message = buildCustomerAccessMessage({
      title: result.invitation.title,
      publicUrl: result.publicUrl,
      portalUrl: result.portalUrl,
      pin: result.pin,
    });
    return (
      <Dialog
        open
        onClose={close}
        title="Undangan aktif"
        description={
          result.firstActivation
            ? "Link kelola dan PIN sudah dibuat. Kirim ketiganya ke customer."
            : "Undangan aktif kembali. Link kelola dan PIN tetap sama seperti sebelumnya."
        }
      >
        <dl className="space-y-3 text-sm">
          <AccessRow label="Link undangan" value={result.publicUrl} />
          <AccessRow label="Link kelola" value={result.portalUrl} />
          <AccessRow label="PIN" value={result.pin} mono />
        </dl>
        {/* Fitur 12 rule 10: a reminder only, the activation already happened. */}
        {result.invitation.paymentCount === 0 ? (
          <Alert variant="warning" className="flex flex-wrap items-center justify-between gap-2">
            <span>Belum ada catatan pembayaran untuk undangan ini.</span>
            <Button
              variant="outline"
              className="h-8 bg-background px-3"
              onClick={() => {
                close();
                onGoToTab("pembayaran");
              }}
            >
              Catat Pembayaran
            </Button>
          </Alert>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            Tutup
          </Button>
          <CopyButton text={message} label="Salin Semua" variant="default" />
        </DialogFooter>
      </Dialog>
    );
  }

  if (mutation.isPending) {
    return (
      <Dialog open onClose={() => undefined} title="Mengaktifkan undangan…">
        <p className="text-sm text-muted-foreground">Memeriksa konten dan pengaturan.</p>
      </Dialog>
    );
  }

  const error = mutation.error;
  const groups =
    isApiError(error, 422) && error.details.length > 0
      ? groupIssues(error.details, category.data?.sections ?? [])
      : [];

  return (
    <Dialog
      open
      onClose={close}
      title="Undangan belum bisa diaktifkan"
      description={groups.length > 0 ? "Lengkapi hal berikut terlebih dahulu:" : undefined}
    >
      {groups.length === 0 ? <Alert variant="error">{error?.message ?? "Terjadi kesalahan."}</Alert> : null}
      <div className="max-h-[50vh] space-y-4 overflow-y-auto">
        {groups.map((group) => (
          <section key={group.key} className="space-y-1">
            <h3 className="text-sm font-semibold">{group.label}</h3>
            <ul className="list-disc space-y-0.5 pl-5 text-sm">
              {group.items.map((item, index) => (
                <li key={index}>
                  {item.field ? <span className="font-medium">{item.field}: </span> : null}
                  <span className="text-destructive">{item.message}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <DialogFooter>
        {groups.some((group) => group.key === "pengaturan") ? (
          <Button
            variant="outline"
            onClick={() => {
              close();
              onGoToTab("pengaturan");
            }}
          >
            Buka Pengaturan
          </Button>
        ) : null}
        {groups.some((group) => group.key !== "pengaturan") ? (
          <Button
            variant="outline"
            onClick={() => {
              close();
              onGoToTab("konten");
            }}
          >
            Buka Konten
          </Button>
        ) : null}
        <Button onClick={close}>Tutup</Button>
      </DialogFooter>
    </Dialog>
  );
}

function AccessRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={mono ? "font-mono text-lg tracking-widest" : "break-all"}>{value}</dd>
    </div>
  );
}
