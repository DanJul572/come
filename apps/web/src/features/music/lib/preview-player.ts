/**
 * Plays a music link in the admin pages (Tes Putar, the play buttons in the table and
 * the settings tab). One player per page, so starting a preview stops the one before
 * (docs/features/06-musik.md §8). Framework-free; usePreviewAudio connects it to React.
 */

export type PreviewStatus = "idle" | "loading" | "playing" | "error";

export interface PreviewState {
  /** Which button started the current preview; null = nothing plays. */
  owner: string | null;
  status: PreviewStatus;
}

/** The part of HTMLAudioElement the player uses, so tests can pass a fake. */
export interface PreviewAudio {
  src: string;
  play(): Promise<void>;
  pause(): void;
  load(): void;
  removeAttribute(name: "src"): void;
  addEventListener(type: "playing" | "error" | "ended", listener: () => void): void;
}

export const IDLE_PREVIEW: PreviewState = { owner: null, status: "idle" };

export interface PreviewPlayer {
  getState(): PreviewState;
  subscribe(listener: () => void): () => void;
  play(owner: string, url: string): void;
  /** Stops the preview. With `owner`, only if that button started it (e.g. on unmount). */
  stop(owner?: string): void;
}

export function createPreviewPlayer(createAudio: () => PreviewAudio): PreviewPlayer {
  let audio: PreviewAudio | null = null;
  let state = IDLE_PREVIEW;
  // Bumped by every play/stop, so a late answer of an older play() is ignored.
  let generation = 0;
  const listeners = new Set<() => void>();

  function setState(next: PreviewState): void {
    state = next;
    for (const listener of listeners) listener();
  }

  function isActive(): boolean {
    return state.owner !== null && (state.status === "loading" || state.status === "playing");
  }

  function getAudio(): PreviewAudio {
    if (audio) return audio;
    const created = createAudio();
    created.addEventListener("playing", () => {
      if (isActive()) setState({ owner: state.owner, status: "playing" });
    });
    // The file cannot be loaded or decoded: wrong link, a share page instead of a file, …
    created.addEventListener("error", () => {
      if (isActive()) setState({ owner: state.owner, status: "error" });
    });
    created.addEventListener("ended", () => {
      if (isActive()) setState(IDLE_PREVIEW);
    });
    audio = created;
    return created;
  }

  function release(): void {
    if (!audio) return;
    audio.pause();
    // Stops the download as well; an empty src would raise an error event in some browsers.
    audio.removeAttribute("src");
    audio.load();
  }

  return {
    getState: () => state,

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    play(owner, url) {
      const current = ++generation;
      release();
      const player = getAudio();
      setState({ owner, status: "loading" });
      player.src = url;
      player.play().then(
        () => {
          if (current === generation && isActive()) setState({ owner, status: "playing" });
        },
        () => {
          if (current === generation && isActive()) setState({ owner, status: "error" });
        },
      );
    },

    stop(owner) {
      if (owner !== undefined && state.owner !== owner) return;
      generation++;
      release();
      if (state !== IDLE_PREVIEW) setState(IDLE_PREVIEW);
    },
  };
}
