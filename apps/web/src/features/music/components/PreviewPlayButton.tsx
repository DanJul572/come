"use client";

import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { usePreviewAudio } from "../lib/usePreviewAudio";

/** Rule 10 / §8: what the admin sees when a link cannot be played. */
export const PREVIEW_FAILED_MESSAGE =
  "Link tidak bisa diputar. Pastikan link langsung ke file audio (bukan halaman berbagi Google Drive/Dropbox).";

interface PreviewPlayButtonProps {
  url: string;
  /** Title of the music, for the screen reader label ("Putar Canon in D"). */
  title: string;
  disabled?: boolean;
  className?: string;
}

/** Small round play/stop button with a short error below it. One preview plays per page. */
export function PreviewPlayButton({ url, title, disabled, className }: PreviewPlayButtonProps) {
  const preview = usePreviewAudio();
  const active = preview.status === "loading" || preview.status === "playing";

  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      <Button
        variant="outline"
        className="size-9 rounded-full p-0"
        disabled={disabled}
        aria-label={active ? `Hentikan ${title}` : `Putar ${title}`}
        title={preview.status === "error" ? PREVIEW_FAILED_MESSAGE : undefined}
        onClick={() => (active ? preview.stop() : preview.play(url))}
      >
        {preview.status === "loading" ? <LoadingIcon /> : active ? <StopIcon /> : <PlayIcon />}
      </Button>
      {preview.status === "error" ? (
        <span role="alert" className="text-xs whitespace-nowrap text-destructive">
          Gagal diputar
        </span>
      ) : null}
    </div>
  );
}

export function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-current">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

export function StopIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-current">
      <path d="M6 6h12v12H6z" />
    </svg>
  );
}

function LoadingIcon() {
  return <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />;
}
