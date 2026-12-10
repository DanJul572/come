"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useCopyToClipboard } from "@/shared/hooks/useCopyToClipboard";
import { Button, type ButtonVariant } from "./button";

interface CopyButtonProps {
  text: string;
  label: string;
  copiedLabel?: string;
  variant?: ButtonVariant;
  className?: string;
}

/** Copies `text`. When copying is impossible, shows the text so it can be copied by hand. */
export function CopyButton({ text, label, copiedLabel = "Tersalin", variant = "outline", className }: CopyButtonProps) {
  const { copied, copy } = useCopyToClipboard();
  const [failed, setFailed] = useState(false);

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        variant={variant}
        className={className}
        onClick={async () => setFailed(!(await copy(text)))}
        aria-live="polite"
      >
        {copied ? <Check /> : <Copy />}
        {copied ? copiedLabel : label}
      </Button>
      {failed ? (
        <p className="max-w-80 text-xs break-all whitespace-pre-line text-muted-foreground">Salin manual: {text}</p>
      ) : null}
    </div>
  );
}
