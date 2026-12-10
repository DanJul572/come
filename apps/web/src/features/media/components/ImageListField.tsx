"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GALLERY_MAX_PHOTOS, type Image } from "@come/shared";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { isAbort, uploadErrorMessage } from "../lib/errors";
import { isBusy, itemsToStart, takeFinished, type UploadStatus } from "../lib/upload-queue";
import { ACCEPT_ATTRIBUTE, checkImageFile, fitToSlots } from "../lib/upload-rules";
import { useUploadMedia } from "../queries/useUploadMedia";
import { useReportBusy } from "./MediaUploadScope";
import { ProgressBar } from "./ProgressBar";

interface ImageListFieldProps {
  value: Image[];
  onChange: (value: Image[]) => void;
  /** Name for screen readers, e.g. "Foto galeri". */
  label: string;
  max?: number;
  /** Problem of each photo, by index (e.g. "Gambar tidak ditemukan" from the API). */
  itemErrors?: readonly (string | null)[];
  id?: string;
  invalid?: boolean;
  describedBy?: string | undefined;
}

interface Item {
  key: string;
  file: File;
  previewUrl: string;
  status: UploadStatus;
  progress: number;
  result?: Image;
  error?: string;
}

let nextKey = 0;

/**
 * A gallery (docs/features/05-media.md §8): several files at once (3 uploads at a time,
 * added in the order chosen), reorder by dragging (mouse, touch, or keyboard: Space then
 * arrow keys), remove per photo, and a "7/10" counter.
 */
export function ImageListField({
  value,
  onChange,
  label,
  max = GALLERY_MAX_PHOTOS,
  itemErrors = [],
  id,
  invalid,
  describedBy,
}: ImageListFieldProps) {
  const upload = useUploadMedia();
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const controllers = useRef(new Map<string, AbortController>());

  // Read in effects and callbacks: always the latest props and items.
  const latest = useRef({ value, onChange, items });
  latest.current = { value, onChange, items };

  useReportBusy(isBusy(items));

  const patch = (key: string, changes: Partial<Item>) =>
    setItems((previous) => previous.map((item) => (item.key === key ? { ...item, ...changes } : item)));

  // Start waiting uploads, at most 3 at a time.
  useEffect(() => {
    for (const key of itemsToStart(items)) {
      const item = items.find((candidate) => candidate.key === key);
      if (!item || controllers.current.has(key)) continue;
      const controller = new AbortController();
      controllers.current.set(key, controller);
      patch(key, { status: "uploading" });
      upload(item.file, { signal: controller.signal, onProgress: (progress) => patch(key, { progress }) })
        .then((media) => patch(key, { status: "done", progress: 1, result: { mediaId: media.id, url: media.url } }))
        .catch((failure: unknown) => {
          if (!isAbort(failure)) patch(key, { status: "error", error: uploadErrorMessage(failure) });
        })
        .finally(() => controllers.current.delete(key));
    }
  }, [items, upload]);

  // Add finished uploads to the gallery, in the order the files were chosen.
  useEffect(() => {
    const { finished, rest } = takeFinished<Image, Item>(items);
    if (finished.length === 0) return;
    const taken = items.filter((item) => !rest.includes(item));
    for (const item of taken) URL.revokeObjectURL(item.previewUrl);
    const next = [...latest.current.value, ...finished];
    latest.current.onChange(next);
    // Until the parent re-renders, so a second batch right after does not drop this one.
    latest.current.value = next;
    // Remove only the taken items, by key. NOT setItems(rest): `rest` is this render's
    // snapshot, and an upload that finished meanwhile (its "done" already queued) would
    // be thrown back to "uploading" forever, or to "waiting" and uploaded a second time.
    const takenKeys = new Set(taken.map((item) => item.key));
    setItems((previous) => previous.filter((item) => !takenKeys.has(item.key)));
  }, [items]);

  // Leaving the page cancels running uploads and frees the previews.
  useEffect(
    () => () => {
      for (const controller of controllers.current.values()) controller.abort();
      for (const item of latest.current.items) URL.revokeObjectURL(item.previewUrl);
    },
    [],
  );

  function addFiles(files: File[]) {
    const pending = items.filter((item) => item.status === "waiting" || item.status === "uploading").length;
    const { accepted, message } = fitToSlots(files, value.length + pending, max);
    setNotice(message);
    const added = accepted.map((file): Item => {
      const problem = checkImageFile(file);
      return {
        key: `upload-${nextKey++}`,
        file,
        previewUrl: URL.createObjectURL(file),
        status: problem ? "error" : "waiting",
        progress: 0,
        ...(problem ? { error: problem } : {}),
      };
    });
    setItems((previous) => [...previous.filter((item) => item.status !== "error"), ...added]);
  }

  function dismiss(key: string) {
    setItems((previous) => {
      const item = previous.find((candidate) => candidate.key === key);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return previous.filter((candidate) => candidate.key !== key);
    });
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    addFiles([...event.dataTransfer.files]);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = value.findIndex((image) => image.mediaId === active.id);
    const to = value.findIndex((image) => image.mediaId === over.id);
    if (from >= 0 && to >= 0) onChange(arrayMove(value, from, to));
  }

  const pendingCount = items.filter((item) => item.status !== "error").length;
  const full = value.length + pendingCount >= max;

  return (
    <div
      id={id}
      aria-describedby={describedBy}
      className={cn(
        "space-y-3 rounded-md border border-dashed p-3 transition-colors",
        dragging && "border-primary bg-primary/5",
        invalid && !dragging && "border-destructive",
      )}
      onDragOver={(event) => {
        // Only files: dragging a photo to reorder it must not light up the drop area.
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={value.map((image) => image.mediaId)} strategy={rectSortingStrategy}>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5" aria-label={label}>
            {value.map((image, index) => (
              <PhotoTile
                key={image.mediaId}
                image={image}
                label={`Foto ${index + 1}`}
                error={itemErrors[index] ?? null}
                onRemove={() => {
                  setNotice(null);
                  onChange(value.filter((_, position) => position !== index));
                }}
              />
            ))}
            {items.map((item) => (
              <UploadTile key={item.key} item={item} onDismiss={() => dismiss(item.key)} />
            ))}
            {!full ? (
              <li>
                <button
                  type="button"
                  onClick={() => input.current?.click()}
                  className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-md border border-dashed text-center text-xs text-muted-foreground outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="text-lg leading-none text-foreground" aria-hidden="true">
                    +
                  </span>
                  Tambah foto
                </button>
              </li>
            ) : null}
          </ul>
        </SortableContext>
      </DndContext>

      <input
        ref={input}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        multiple
        hidden
        aria-label={`Pilih file ${label}`}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          if (files.length > 0) addFiles(files);
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>Pilih atau seret beberapa foto sekaligus · JPG, PNG, WebP, maks. 5 MB per foto · seret foto untuk mengurutkan</span>
        <span className="tabular-nums" aria-live="polite">
          {value.length}/{max} foto
        </span>
      </div>
      {notice ? (
        <p role="status" className="text-sm text-amber-700">
          {notice}
        </p>
      ) : null}
    </div>
  );
}

function PhotoTile({ image, label, error, onRemove }: { image: Image; label: string; error: string | null; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: image.mediaId,
  });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("relative", isDragging && "z-10")}
    >
      <img
        src={image.url}
        alt={label}
        className={cn(
          "aspect-square w-full rounded-md border bg-muted object-cover",
          error && "ring-2 ring-destructive",
          isDragging && "shadow-lg",
        )}
      />
      <button
        ref={setActivatorNodeRef}
        type="button"
        className="absolute top-1 left-1 cursor-grab touch-none rounded bg-background/85 px-1.5 text-sm text-muted-foreground shadow outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
        aria-label={`Geser untuk mengurutkan ${label}`}
        {...attributes}
        {...listeners}
      >
        <span aria-hidden="true">⠿</span>
      </button>
      <button
        type="button"
        onClick={onRemove}
        className="absolute top-1 right-1 rounded bg-background/85 px-1.5 text-sm text-destructive shadow outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Hapus ${label}`}
      >
        <span aria-hidden="true">✕</span>
      </button>
      {error ? <p className="mt-1 text-xs text-destructive">{error}</p> : null}
    </li>
  );
}

function UploadTile({ item, onDismiss }: { item: Item; onDismiss: () => void }) {
  return (
    <li className="relative">
      <img
        src={item.previewUrl}
        alt=""
        className={cn(
          "aspect-square w-full rounded-md border object-cover",
          item.status === "error" ? "opacity-40 ring-2 ring-destructive" : "opacity-60",
        )}
      />
      {item.status === "error" ? (
        <>
          <button
            type="button"
            onClick={onDismiss}
            className="absolute top-1 right-1 rounded bg-background/85 px-1.5 text-sm shadow outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Tutup pesan gagal untuk ${item.file.name}`}
          >
            <span aria-hidden="true">✕</span>
          </button>
          <p role="alert" className="mt-1 text-xs text-destructive">
            {item.file.name}: {item.error}
          </p>
        </>
      ) : (
        <div className="absolute inset-x-1.5 bottom-1.5 space-y-1">
          <span className="block text-center text-[11px] font-medium text-foreground">
            {item.status === "waiting" ? "Menunggu…" : `${Math.round(item.progress * 100)}%`}
          </span>
          <ProgressBar value={item.progress} label={`Upload ${item.file.name}`} />
        </div>
      )}
    </li>
  );
}
