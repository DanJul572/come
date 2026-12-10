"use client";

import type { InvitationDetail } from "@come/shared";
import { useState } from "react";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import { useActivateInvitation, useDeactivateInvitation } from "../queries/mutations";
import { ActivationDialog } from "./ActivationDialog";

/** "Aktifkan" for DRAF/NONAKTIF, "Nonaktifkan" (with confirmation) for AKTIF/BERAKHIR (§4.3). */
export function StatusActions({
  invitation,
  hasUnsavedContent,
  onGoToTab,
}: {
  invitation: InvitationDetail;
  /** Activation checks the SAVED content, so unsaved edits would be ignored. */
  hasUnsavedContent: boolean;
  onGoToTab: (tab: "konten" | "pengaturan" | "pembayaran") => void;
}) {
  const activate = useActivateInvitation(invitation.id);
  const deactivate = useDeactivateInvitation(invitation.id);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [unsavedNotice, setUnsavedNotice] = useState(false);
  const live = invitation.status === "ACTIVE";

  return (
    <>
      {live ? (
        <Button variant="outline" onClick={() => setConfirmDeactivate(true)}>
          Nonaktifkan
        </Button>
      ) : (
        <Button
          onClick={() => (hasUnsavedContent ? setUnsavedNotice(true) : activate.mutate())}
          disabled={activate.isPending}
        >
          Aktifkan
        </Button>
      )}

      <ActivationDialog invitation={invitation} mutation={activate} onGoToTab={onGoToTab} />

      <Dialog
        open={unsavedNotice}
        onClose={() => setUnsavedNotice(false)}
        title="Simpan konten dulu"
        description="Ada perubahan konten yang belum disimpan. Aktivasi memeriksa konten yang tersimpan, jadi simpan perubahan itu terlebih dahulu."
      >
        <DialogFooter>
          <Button variant="outline" onClick={() => setUnsavedNotice(false)}>
            Tutup
          </Button>
          <Button
            onClick={() => {
              setUnsavedNotice(false);
              onGoToTab("konten");
            }}
          >
            Buka Konten
          </Button>
        </DialogFooter>
      </Dialog>

      <Dialog
        open={confirmDeactivate}
        onClose={() => {
          setConfirmDeactivate(false);
          deactivate.reset();
        }}
        title="Nonaktifkan undangan?"
        description="Link undangan dan halaman kelola customer langsung tertutup. Tidak ada data yang dihapus, dan undangan bisa diaktifkan kembali."
      >
        {deactivate.error ? <Alert variant="error">{deactivate.error.message}</Alert> : null}
        <DialogFooter>
          <Button variant="outline" onClick={() => setConfirmDeactivate(false)} disabled={deactivate.isPending}>
            Batal
          </Button>
          <Button
            disabled={deactivate.isPending}
            onClick={() => deactivate.mutate(undefined, { onSuccess: () => setConfirmDeactivate(false) })}
          >
            {deactivate.isPending ? "Menonaktifkan…" : "Nonaktifkan"}
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  );
}
