"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  createMusicSchema,
  getMusicUrlError,
  hasMp3Extension,
  type CreateMusicData,
  type CreateMusicInput,
  type MusicItem,
} from "@come/shared";
import { useForm, useWatch } from "react-hook-form";
import { applyApiError } from "@/shared/lib/form-errors";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { usePreviewAudio } from "../lib/usePreviewAudio";
import { useCreateMusic, useUpdateMusic } from "../queries/mutations";
import { PREVIEW_FAILED_MESSAGE, PlayIcon, StopIcon } from "./PreviewPlayButton";

interface MusicFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** The music to change; undefined = add a new one. */
  music?: MusicItem | undefined;
}

/** "Tambah Musik" / "Ubah Musik": title, link and Tes Putar (§8). */
export function MusicFormDialog({ open, onClose, music }: MusicFormDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} title={music ? "Ubah Musik" : "Tambah Musik"}>
      {/* Mounted only while open (Dialog renders nothing when closed): a fresh form every time,
          and closing the dialog stops Tes Putar. */}
      <MusicForm music={music} onDone={onClose} />
    </Dialog>
  );
}

function MusicForm({ music, onDone }: { music: MusicItem | undefined; onDone: () => void }) {
  const create = useCreateMusic();
  const update = useUpdateMusic(music?.id ?? "");
  const preview = usePreviewAudio();
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CreateMusicInput, unknown, CreateMusicData>({
    resolver: zodResolver(createMusicSchema),
    defaultValues: { title: music?.title ?? "", url: music?.url ?? "" },
  });
  const url = useWatch({ control, name: "url" }).trim();
  const urlValid = url !== "" && getMusicUrlError(url) === null;
  const testing = preview.status === "loading" || preview.status === "playing";

  function testPlay() {
    if (testing) {
      preview.stop();
      return;
    }
    const error = url === "" ? "Isi link terlebih dahulu" : getMusicUrlError(url);
    if (error) {
      setError("url", { type: "client", message: error });
      return;
    }
    clearErrors("url");
    preview.play(url);
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (music) await update.mutateAsync({ ...values, isActive: music.isActive });
      else await create.mutateAsync(values);
      onDone();
    } catch (error) {
      applyApiError(error, setError, ["title", "url"]);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {errors.root?.server ? <Alert variant="error">{errors.root.server.message}</Alert> : null}
      {music && music.usedCount > 0 ? (
        <Alert variant="warning">
          Musik ini dipakai {music.usedCount} undangan. Perubahan judul dan link langsung berlaku di semua undangan
          tersebut.
        </Alert>
      ) : null}

      <FormField id="music-title" label="Judul" error={errors.title?.message}>
        <Input
          id="music-title"
          autoComplete="off"
          placeholder="Contoh: Canon in D — Pachelbel"
          aria-invalid={!!errors.title}
          aria-describedby="music-title-error"
          {...register("title")}
        />
      </FormField>

      <FormField id="music-url" label="Link file musik" error={errors.url?.message}>
        <div className="flex gap-2">
          <Input
            id="music-url"
            type="url"
            inputMode="url"
            autoComplete="off"
            placeholder="https://contoh.com/lagu.mp3"
            aria-invalid={!!errors.url}
            aria-describedby="music-url-error music-url-hint music-url-test"
            {...register("url", { onChange: () => preview.stop() })}
          />
          <Button variant="outline" className="shrink-0" onClick={testPlay}>
            {testing ? <StopIcon /> : <PlayIcon />}
            {testing ? "Hentikan" : "Tes Putar"}
          </Button>
        </div>
        <p id="music-url-hint" className="text-sm text-muted-foreground">
          Link harus diawali https:// dan langsung ke file audio. Tekan <strong>Tes Putar</strong> untuk memastikan
          musiknya bisa diputar sebelum menyimpan.
        </p>
        {urlValid && !hasMp3Extension(url) ? (
          <p className="text-sm text-amber-700">
            Link tidak berakhiran .mp3. Tetap bisa disimpan, tetapi pastikan dengan Tes Putar.
          </p>
        ) : null}
        <p id="music-url-test" aria-live="polite" className="text-sm">
          {preview.status === "loading" ? <span className="text-muted-foreground">Memuat musik…</span> : null}
          {preview.status === "playing" ? <span className="text-green-700">Sedang diputar</span> : null}
          {preview.status === "error" ? <span className="text-destructive">{PREVIEW_FAILED_MESSAGE}</span> : null}
        </p>
      </FormField>

      <DialogFooter>
        <Button variant="outline" onClick={onDone} disabled={isSubmitting}>
          Batal
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Menyimpan…" : "Simpan"}
        </Button>
      </DialogFooter>
    </form>
  );
}
