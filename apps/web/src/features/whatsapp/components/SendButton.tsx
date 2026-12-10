"use client";

import { Send } from "lucide-react";
import type { Ref } from "react";
import { cn } from "@/shared/lib/utils";
import { Button, buttonClassName } from "@/shared/ui/button";

interface SendButtonProps {
  guestName: string;
  /** The wa.me link; null while the message is loading. */
  href: string | null;
  /** Set when sending is not possible now (rule 16); the button is disabled. */
  disabledReason: string | null;
  /** Called when the link is opened: marks the guest as sent. */
  onSend: () => void;
  ref?: Ref<HTMLAnchorElement>;
  className?: string;
}

const GREEN = "bg-green-600 text-white hover:bg-green-700 focus-visible:ring-green-700";

/**
 * "Kirim": a real link to wa.me, not window.open() after a request, so pop-up blockers
 * (Safari iOS) let it through (docs/features/10-whatsapp.md rule 12). The click is not
 * stopped: the browser opens WhatsApp while onSend saves "sudah dikirim".
 */
export function SendButton({ guestName, href, disabledReason, onSend, ref, className }: SendButtonProps) {
  if (!href || disabledReason) {
    return (
      <Button disabled className={cn("h-8 px-3", GREEN, className)} title={disabledReason ?? "Memuat pesan WA…"}>
        <Send />
        Kirim
      </Button>
    );
  }
  return (
    <a
      ref={ref}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Kirim undangan ke ${guestName} lewat WhatsApp`}
      onClick={onSend}
      // A middle click opens the link in a new tab without a click event.
      onAuxClick={(event) => {
        if (event.button === 1) onSend();
      }}
      className={buttonClassName({ className: cn("h-8 px-3", GREEN, className) })}
    >
      <Send />
      Kirim
    </a>
  );
}
