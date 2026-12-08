"use client";

import { getYoutubeVideoId } from "@come/shared";
import { useState } from "react";
import { cn } from "@/shared/lib/utils";

interface YoutubeEmbedProps {
  url: string;
  title?: string;
  className?: string;
}

/**
 * Light YouTube player (fitur 07 §8.7): only the thumbnail is loaded first; the heavy
 * YouTube iframe is created when the guest presses play. Uses youtube-nocookie.com,
 * which sets no tracking cookies until the video is played.
 */
export function YoutubeEmbed({ url, title = "Video", className }: YoutubeEmbedProps) {
  const [playing, setPlaying] = useState(false);
  const videoId = getYoutubeVideoId(url);
  if (!videoId) return null;

  return (
    <div className={cn("relative aspect-video w-full overflow-hidden bg-black", className)}>
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 size-full border-0"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Putar ${title}`}
          className="group absolute inset-0 size-full"
        >
          <img
            src={`https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`}
            alt=""
            loading="lazy"
            className="size-full object-cover opacity-90 transition-opacity group-hover:opacity-100"
          />
          <span className="absolute inset-0 m-auto flex size-14 items-center justify-center rounded-full bg-black/70 text-white">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="ml-1 size-7 fill-current">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
