"use client";

import type { MusicItem } from "@come/shared";
import { Select } from "@/shared/ui/select";
import { useMusicList } from "../queries/useMusicList";
import { PreviewPlayButton } from "./PreviewPlayButton";

interface MusicSelectProps {
  id: string;
  /** Chosen music id; "" = no music. */
  value: string;
  onChange: (value: string) => void;
  /** The music saved on the invitation: offered even when it was deactivated (rule 3). */
  savedMusicId: string | null;
  invalid?: boolean;
  describedBy?: string;
}

/** Rule 11 / §8: active music, plus the saved one if inactive. */
function optionsOf(music: MusicItem[], savedMusicId: string | null): MusicItem[] {
  return music.filter((item) => item.isActive || item.id === savedMusicId);
}

/** Music dropdown of the invitation settings, with a preview button for the chosen music. */
export function MusicSelect({ id, value, onChange, savedMusicId, invalid, describedBy }: MusicSelectProps) {
  const music = useMusicList();
  const options = optionsOf(music.data ?? [], savedMusicId);
  const chosen = options.find((item) => item.id === value);

  return (
    <div className="space-y-1">
      <div className="flex items-start gap-2">
        <Select
          id={id}
          value={music.isSuccess ? value : ""}
          disabled={!music.isSuccess}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">{music.isPending ? "Memuat musik…" : "Tanpa musik"}</option>
          {options.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
              {item.isActive ? "" : " (nonaktif)"}
            </option>
          ))}
        </Select>
        {chosen ? <PreviewPlayButton url={chosen.url} title={chosen.title} /> : null}
      </div>
      {music.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Daftar musik gagal dimuat: {music.error.message}{" "}
          <button type="button" className="underline" onClick={() => void music.refetch()}>
            Coba lagi
          </button>
        </p>
      ) : null}
      {music.isSuccess && options.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada musik aktif. Tambahkan di menu Musik.</p>
      ) : null}
    </div>
  );
}
