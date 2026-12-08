"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import type { UnsavedChangesGuard } from "../hooks/useUnsavedChangesGuard";

/** Asks before leaving the page while a form has unsaved changes. */
export function UnsavedChangesDialog({ guard }: { guard: UnsavedChangesGuard }) {
  return (
    <Dialog
      open={guard.pendingHref !== null}
      onClose={guard.stay}
      title="Tinggalkan halaman?"
      description="Ada perubahan yang belum disimpan. Jika halaman ditinggalkan, perubahan itu hilang."
    >
      <DialogFooter>
        <Button variant="outline" onClick={guard.stay}>
          Tetap di sini
        </Button>
        <Button onClick={guard.leave}>
          Tinggalkan
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
