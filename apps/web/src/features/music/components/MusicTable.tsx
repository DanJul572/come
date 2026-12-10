"use client";

import type { MusicItem } from "@come/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { LoadError } from "@/shared/ui/load-error";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { useMusicList } from "../queries/useMusicList";
import { DeleteMusicDialog } from "./DeleteMusicDialog";
import { MusicFormDialog } from "./MusicFormDialog";
import { MusicRow } from "./MusicRow";

/** /admin/musik: the music collection (docs/features/06-musik.md §8). */
export function MusicTable() {
  const music = useMusicList();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MusicItem | undefined>(undefined);
  const [deleting, setDeleting] = useState<MusicItem | null>(null);

  function openForm(item?: MusicItem) {
    setEditing(item);
    setFormOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">Musik</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Koleksi musik latar berupa link file .mp3. Musik aktif bisa dipilih di tab Pengaturan undangan. Musik yang
            dinonaktifkan tidak muncul di pilihan baru, tetapi tetap diputar di undangan yang sudah memakainya.
          </p>
        </div>
        <Button onClick={() => openForm()}>
          <Plus />
          Tambah Musik
        </Button>
      </div>

      {music.isPending ? <p className="text-sm text-muted-foreground">Memuat…</p> : null}
      {music.isError ? <LoadError message={music.error.message} onRetry={() => void music.refetch()} /> : null}

      {music.isSuccess && music.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada musik. Tambahkan musik pertama dengan tombol di atas.</p>
      ) : null}

      {music.isSuccess && music.data.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <span className="sr-only">Putar</span>
                  </TableHead>
                  <TableHead>Musik</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Dipakai</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {music.data.map((item) => (
                  <MusicRow
                    key={item.id}
                    music={item}
                    onEdit={() => openForm(item)}
                    onDelete={() => setDeleting(item)}
                  />
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      <MusicFormDialog open={formOpen} onClose={() => setFormOpen(false)} music={editing} />
      {deleting ? <DeleteMusicDialog music={deleting} onClose={() => setDeleting(null)} /> : null}
    </div>
  );
}
