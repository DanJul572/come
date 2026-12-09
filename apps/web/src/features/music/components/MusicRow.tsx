"use client";

import type { MusicItem } from "@come/shared";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { CopyButton } from "@/shared/ui/copy-button";
import { Switch } from "@/shared/ui/switch";
import { TableCell, TableRow } from "@/shared/ui/table";
import { useUpdateMusic } from "../queries/mutations";
import { PreviewPlayButton } from "./PreviewPlayButton";

interface MusicRowProps {
  music: MusicItem;
  onEdit: () => void;
  onDelete: () => void;
}

/** One music: preview, title, link, active switch, usage, edit and delete (§8). */
export function MusicRow({ music, onEdit, onDelete }: MusicRowProps) {
  const update = useUpdateMusic(music.id);
  const inUse = music.usedCount > 0;

  return (
    <TableRow>
      <TableCell className="w-14">
        <PreviewPlayButton url={music.url} title={music.title} />
      </TableCell>
      <TableCell>
        <p className="font-medium">{music.title}</p>
        <div className="flex items-center gap-2">
          <a
            href={music.url}
            target="_blank"
            rel="noopener noreferrer"
            title={music.url}
            className="block max-w-72 truncate font-mono text-xs text-muted-foreground hover:underline"
          >
            {music.url}
          </a>
          <CopyButton text={music.url} label="Salin" variant="ghost" className="h-6 px-2 text-xs" />
        </div>
      </TableCell>
      <TableCell>
        <div className="flex w-48 flex-col gap-1">
          <div className="flex items-center gap-2">
            <Switch
              checked={music.isActive}
              onCheckedChange={(isActive) => update.mutate({ title: music.title, url: music.url, isActive })}
              disabled={update.isPending}
              aria-label={`Aktifkan ${music.title}`}
            />
            <Badge variant={music.isActive ? "default" : "secondary"}>{music.isActive ? "Aktif" : "Nonaktif"}</Badge>
          </div>
          {/* Rule 3: deactivating only hides it from new choices. */}
          {!music.isActive && inUse ? (
            <p className="text-xs text-muted-foreground">Tetap diputar di {music.usedCount} undangan</p>
          ) : null}
          {update.error ? (
            <p role="alert" className="text-xs text-destructive">
              {update.error.message}
            </p>
          ) : null}
        </div>
      </TableCell>
      <TableCell className="text-right tabular-nums">{music.usedCount}</TableCell>
      <TableCell>
        <div className="flex flex-col items-end gap-1">
          <div className="flex gap-2">
            <Button variant="outline" onClick={onEdit}>
              Edit
            </Button>
            <Button
              variant="outline"
              className="border-destructive/50 text-destructive hover:bg-destructive/5"
              disabled={inUse}
              aria-describedby={inUse ? `music-${music.id}-in-use` : undefined}
              onClick={onDelete}
            >
              Hapus
            </Button>
          </div>
          {inUse ? (
            <p id={`music-${music.id}-in-use`} className="text-xs text-muted-foreground">
              Dipakai undangan, tidak bisa dihapus
            </p>
          ) : null}
        </div>
      </TableCell>
    </TableRow>
  );
}
