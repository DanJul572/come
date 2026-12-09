"use client";

import type { MusicItem } from "@come/shared";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import { useDeleteMusic } from "../queries/mutations";

/** Rule 4: a music that no invitation uses is deleted permanently, after confirmation. */
export function DeleteMusicDialog({ music, onClose }: { music: MusicItem; onClose: () => void }) {
  const remove = useDeleteMusic(music.id);

  return (
    <Dialog
      open
      onClose={onClose}
      title="Hapus musik ini?"
      description={
        <>
          <strong className="text-foreground">{music.title}</strong> dihapus permanen dari koleksi musik. Tindakan ini
          tidak bisa dibatalkan.
        </>
      }
    >
      {/* 409: an invitation picked the music after the list was loaded (rule 3). */}
      {remove.error ? <Alert variant="error">{remove.error.message}</Alert> : null}
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={remove.isPending}>
          Batal
        </Button>
        <Button
          className="bg-destructive text-white hover:bg-destructive/90"
          disabled={remove.isPending}
          onClick={() => remove.mutate(undefined, { onSuccess: onClose })}
        >
          {remove.isPending ? "Menghapus…" : "Hapus Permanen"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
