"use client";

import type { Image } from "@come/shared";
import { Button, buttonClassName } from "@/shared/ui/button";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";

/** The proof image at full size (§8), only on admin pages (rule 6). */
export function ProofDialog({ proof, title, onClose }: { proof: Image; title: string; onClose: () => void }) {
  return (
    <Dialog open onClose={onClose} title="Bukti bayar" description={title} className="max-w-3xl">
      <img src={proof.url} alt={`Bukti bayar ${title}`} className="mx-auto max-h-[70dvh] w-auto rounded-md border" />
      <DialogFooter>
        <a href={proof.url} target="_blank" rel="noopener noreferrer" className={buttonClassName({ variant: "outline" })}>
          Buka di tab baru
        </a>
        <Button onClick={onClose}>Tutup</Button>
      </DialogFooter>
    </Dialog>
  );
}
