"use client";

import type { InvitationDetail } from "@come/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { isApiError } from "@/shared/lib/http";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { useDeleteInvitation } from "../queries/mutations";

/** Rules 21–22: only DRAF/NONAKTIF, permanent, confirmed by typing the slug. */
export function DeleteInvitationCard({ invitation }: { invitation: InvitationDetail }) {
  const router = useRouter();
  const remove = useDeleteInvitation(invitation.id);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const canDelete = invitation.status !== "ACTIVE";
  const fieldError = isApiError(remove.error, 422) ? remove.error.details[0]?.message : undefined;

  function close() {
    setOpen(false);
    setTyped("");
    remove.reset();
  }

  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle>Hapus undangan</CardTitle>
        <CardDescription>
          Menghapus undangan beserta tamu, RSVP, catatan pembayaran, dan gambarnya secara permanen.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {canDelete ? null : (
          <p className="text-sm text-muted-foreground">Undangan yang aktif harus dinonaktifkan dulu sebelum dihapus.</p>
        )}
        <Button
          variant="outline"
          className="border-destructive/50 text-destructive hover:bg-destructive/5"
          disabled={!canDelete}
          onClick={() => setOpen(true)}
        >
          Hapus Undangan
        </Button>
      </CardContent>

      <Dialog
        open={open}
        onClose={close}
        title="Hapus undangan ini?"
        description={
          <>
            Tindakan ini tidak bisa dibatalkan. Ketik <strong className="font-mono">{invitation.slug}</strong> untuk
            konfirmasi.
          </>
        }
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            remove.mutate(typed.trim(), { onSuccess: () => router.replace("/admin/undangan") });
          }}
        >
          {remove.error && !fieldError ? <Alert variant="error">{remove.error.message}</Alert> : null}
          <FormField id="confirm-slug" label="Slug undangan" error={fieldError}>
            <Input
              id="confirm-slug"
              autoComplete="off"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              aria-invalid={!!fieldError}
              aria-describedby="confirm-slug-error"
            />
          </FormField>
          <DialogFooter>
            <Button variant="outline" onClick={close} disabled={remove.isPending}>
              Batal
            </Button>
            <Button
              type="submit"
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={typed.trim() !== invitation.slug || remove.isPending}
            >
              {remove.isPending ? "Menghapus…" : "Hapus Permanen"}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </Card>
  );
}
