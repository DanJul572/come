"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useCopyToClipboard } from "@/shared/hooks/useCopyToClipboard";
import { Button } from "@/shared/ui/button";

/** "Salin Link Demo": copies https://domain.com/demo/<slug> to send to a customer. */
export function DemoLinkButton({ demoUrl }: { demoUrl: string }) {
  const { copied, copy } = useCopyToClipboard();
  const [failed, setFailed] = useState(false);

  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant="outline" onClick={async () => setFailed(!(await copy(demoUrl)))} aria-live="polite">
        {copied ? <Check /> : <Copy />}
        {copied ? "Tersalin" : "Salin Link Demo"}
      </Button>
      {failed ? (
        <p className="max-w-56 text-right text-xs break-all text-muted-foreground">Salin manual: {demoUrl}</p>
      ) : null}
    </div>
  );
}
