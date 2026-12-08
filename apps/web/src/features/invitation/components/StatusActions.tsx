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
  onGoToTab,
}: {
  invitation: InvitationDetail;
  onGoToTab: (tab: "konten" | "pengaturan") => void;
}) {
  const activate = useActivateInvitation(invitation.id);
  const deactivate = useDeactivateInvitation(invitation.id);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const live = invitation.status === "ACTIVE";

  return (
    <>
      {live ? (
        <Button variant="outline" onClick={() => setConfirmDeactivate(true)}>
          Nonaktifkan
        </Button>
      ) : (
        <Button onClick={() => activate.mutate()} disabled={activate.isPending}>
          Aktifkan
        </Button>
      )}

      <ActivationDialog invitation={invitation} mutation={activate} onGoToTab={onGoToTab} />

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
