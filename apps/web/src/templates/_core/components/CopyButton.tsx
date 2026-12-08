"use client";

import type { ReactNode } from "react";
import { useCopyToClipboard } from "../hooks/useCopyToClipboard";

interface CopyButtonProps {
  /** The text to copy, e.g. an account number. */
  text: string;
  className?: string;
  children?: ReactNode;
  copiedLabel?: ReactNode;
}

/** "Salin" button that briefly shows "Tersalin" (e.g. for account numbers in Amplop). */
export function CopyButton({ text, className, children = "Salin", copiedLabel = "Tersalin" }: CopyButtonProps) {
  const { copied, copy } = useCopyToClipboard();
  return (
    <button type="button" className={className} onClick={() => void copy(text)} aria-live="polite">
      {copied ? copiedLabel : children}
    </button>
  );
}
