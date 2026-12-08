"use client";

import { useEffect, useRef, useState } from "react";
import { followsOwnSaves } from "../lib/own-versions";

/**
 * The `updatedAt` a form's values are based on, which it sends when saving (rule 26).
 *
 * When the invitation changes on the server (background refetch, or this tab saving
 * the other form):
 * - without unsaved edits the form takes the new data (`resetToServer`);
 * - with unsaved edits it keeps them and its old version, so saving reports
 *   EDIT_CONFLICT, unless the change came only from this tab's own saves.
 */
export function useEditBase(serverVersion: string, isDirty: boolean, resetToServer: () => void) {
  const [base, setBase] = useState(serverVersion);
  // Read inside the effect without re-running it on every keystroke.
  const latest = useRef({ isDirty, resetToServer });
  latest.current = { isDirty, resetToServer };

  useEffect(() => {
    if (serverVersion === base) return;
    if (!latest.current.isDirty) {
      latest.current.resetToServer();
      setBase(serverVersion);
    } else if (followsOwnSaves(base, serverVersion)) {
      setBase(serverVersion);
    }
    // `base` is left out on purpose: only a new server version should trigger this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverVersion]);

  return {
    base,
    /** After saving or reloading: the form now shows exactly this version. */
    setBase,
    /** true when the server has a version this form has not taken over. */
    isStale: base !== serverVersion,
  };
}
