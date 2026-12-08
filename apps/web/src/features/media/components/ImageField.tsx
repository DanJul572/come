"use client";

import type { Image } from "@come/shared";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { isAbort, uploadErrorMessage } from "../lib/errors";
import { ACCEPT_ATTRIBUTE, checkImageFile } from "../lib/upload-rules";
import { useUploadMedia } from "../queries/useUploadMedia";
import { useReportBusy } from "./MediaUploadScope";
import { ProgressBar } from "./ProgressBar";

interface ImageFieldProps {
  value: Image | null;
  onChange: (value: Image | null) => void;
  /** Name for screen readers, e.g. "Foto cover". */
  label: string;
  /** Also create the link-preview version (only the cover photo, rule 6). */
  og?: boolean;
  id?: string;
  invalid?: boolean;
  describedBy?: string | undefined;
}

type Upload = { previewUrl: string; progress: number; controller: AbortController };

/**
 * One image (docs/features/05-media.md §8): click or drop a file, see a preview and the
 * upload progress, then replace or remove it. The value only changes once the upload
 * succeeded; the form stores it when the admin clicks Save.
 */
export function ImageField({ value, onChange, label, og = false, id, invalid, describedBy }: ImageFieldProps) {
  const upload = useUploadMedia();
  const input = useRef<HTMLInputElement>(null);
  const [current, setCurrent] = useState<Upload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useReportBusy(current !== null);

  // Leaving the page (or closing the section) cancels a running upload.
  const currentRef = useRef(current);
  currentRef.current = current;
  useEffect(() => () => currentRef.current?.controller.abort(), []);

  function start(file: File) {
    const problem = checkImageFile(file);
    setError(problem);
    if (problem) return;

    current?.controller.abort();
    const next: Upload = { previewUrl: URL.createObjectURL(file), progress: 0, controller: new AbortController() };
    setCurrent(next);
    upload(file, {
      og,
      signal: next.controller.signal,
      onProgress: (progress) =>
        setCurrent((state) => (state?.controller === next.controller ? { ...state, progress } : state)),
    })
      .then((media) => onChangeRef.current({ mediaId: media.id, url: media.url }))
      .catch((failure: unknown) => {
        if (!isAbort(failure)) setError(uploadErrorMessage(failure));
      })
      .finally(() => {
        URL.revokeObjectURL(next.previewUrl);
        setCurrent((state) => (state?.controller === next.controller ? null : state));
      });
  }

  function pick() {
    input.current?.click();
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) start(file);
  }

  return (
    <div className="space-y-2">
      <div
        id={id}
        aria-describedby={describedBy}
        className={cn(
          "rounded-md border border-dashed p-3 transition-colors",
          dragging && "border-primary bg-primary/5",
          invalid && !dragging && "border-destructive",
        )}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        {current ? (
          <div className="flex items-center gap-3">
            <img src={current.previewUrl} alt="" className="size-20 shrink-0 rounded border object-cover opacity-60" />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-sm text-muted-foreground">Mengunggah… {Math.round(current.progress * 100)}%</p>
              <ProgressBar value={current.progress} label={`Upload ${label}`} />
            </div>
            <Button variant="ghost" onClick={() => current.controller.abort()}>
              Batal
            </Button>
          </div>
        ) : value ? (
          <div className="flex flex-wrap items-end gap-3">
            <img src={value.url} alt={`Pratinjau ${label}`} className="max-h-48 max-w-full rounded border bg-muted object-contain" />
            <div className="flex gap-2">
              <Button variant="outline" onClick={pick}>
                Ganti
              </Button>
              <Button variant="ghost" className="text-destructive" onClick={() => onChange(null)}>
                Hapus
              </Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={pick}
            className="flex w-full flex-col items-center gap-1 rounded py-6 text-sm text-muted-foreground outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="font-medium text-foreground">Pilih gambar</span>
            <span>atau seret ke sini · JPG, PNG, WebP, maks. 5 MB</span>
          </button>
        )}
        <input
          ref={input}
          type="file"
          accept={ACCEPT_ATTRIBUTE}
          hidden
          aria-label={`Pilih file ${label}`}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = ""; // the same file can be chosen again
            if (file) start(file);
          }}
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
