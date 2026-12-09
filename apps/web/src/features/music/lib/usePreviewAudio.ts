"use client";

import { useCallback, useEffect, useId, useSyncExternalStore } from "react";
import { IDLE_PREVIEW, createPreviewPlayer, type PreviewPlayer, type PreviewStatus } from "./preview-player";

let browserPlayer: PreviewPlayer | null = null;

/** Created on first use in the browser (there is no Audio during server rendering). */
function getPlayer(): PreviewPlayer {
  browserPlayer ??= createPreviewPlayer(() => new Audio());
  return browserPlayer;
}

const subscribe = (listener: () => void) => getPlayer().subscribe(listener);
const getSnapshot = () => getPlayer().getState();
const getServerSnapshot = () => IDLE_PREVIEW;

/**
 * Preview of a music link for ONE button. `status` is that button's own state: when
 * another button starts playing, this one goes back to "idle". Unmounting the button
 * (closing a dialog, leaving the page) stops its preview.
 */
export function usePreviewAudio(): {
  status: PreviewStatus;
  play: (url: string) => void;
  stop: () => void;
} {
  const owner = useId();
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => () => getPlayer().stop(owner), [owner]);

  const play = useCallback((url: string) => getPlayer().play(owner, url), [owner]);
  const stop = useCallback(() => getPlayer().stop(owner), [owner]);

  return { status: state.owner === owner ? state.status : "idle", play, stop };
}
