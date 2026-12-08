"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib/utils";
import { useInvitationOpen } from "./CoverGate";

interface MusicPlayerProps {
  /** Link to the .mp3 file (fitur 06). */
  src: string;
  /** From TemplateModule.musicPlayerClassName, so the button matches the design. */
  className?: string | undefined;
}

/**
 * Floating play/pause button for the background music (docs/features/06-musik.md §5).
 * Starts when the guest opens the invitation (browsers block sound before a click),
 * loops, and hides itself if the file cannot be loaded.
 */
export function MusicPlayer({ src, className }: MusicPlayerProps) {
  const { opened } = useInvitationOpen();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // play() is rejected when the browser still refuses sound: the guest can press the button.
    if (opened) audioRef.current?.play().catch(() => undefined);
  }, [opened]);

  if (failed) return null;

  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => undefined);
    else audio.pause();
  }

  return (
    <>
      <audio
        ref={audioRef}
        src={src}
        loop
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
      />
      {opened ? (
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Jeda musik" : "Putar musik"}
          aria-pressed={playing}
          className={cn(
            "fixed right-4 bottom-4 z-40 flex size-11 items-center justify-center rounded-full shadow-lg",
            className,
          )}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
      ) : null}
    </>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-current">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-current">
      <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
    </svg>
  );
}
