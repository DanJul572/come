"use client";

import type { GuestItem } from "@come/shared";
import { CircleCheck, CircleDashed, Pencil, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { SendButton } from "@/features/whatsapp";
import { CopyButton } from "@/shared/ui/copy-button";
import { DropdownMenu } from "@/shared/ui/dropdown-menu";

/** What the list needs for Kirim WA (docs/features/10-whatsapp.md rules 12–20). */
export interface GuestSendProps {
  /** The guest's wa.me link; null while the message is loading. */
  buildHref: (guest: GuestItem) => string | null;
  /** Set when Kirim is not possible now (rule 16). */
  disabledReason: string | null;
  onSend: (guest: GuestItem) => void;
  /** Manual marking from the ⋯ menu (rule 14). */
  onMark: (guest: GuestItem, sent: boolean) => void;
  /** The next guest to send to after a Kirim (rule 20). */
  highlightId: string | null;
  /** Guests whose "sudah dikirim" could not be saved (rule 12). */
  failedIds: ReadonlySet<string>;
}

interface GuestRowActionsProps {
  guest: GuestItem;
  readOnly: boolean;
  send: GuestSendProps;
  onEdit: (guest: GuestItem) => void;
  onDelete: (guest: GuestItem) => void;
  /** 44 px tall, for thumbs (customer portal on a phone). */
  large?: boolean;
}

/**
 * Kirim and Salin Link stay visible; Ubah, Tandai sudah/belum dikirim and Hapus sit in the
 * ⋯ menu, so the row still fits at 1024 px next to the admin sidebar (§8). The highlighted
 * row's Kirim gets the focus, so Enter sends to the next guest.
 */
export function GuestRowActions({ guest, readOnly, send, onEdit, onDelete, large = false }: GuestRowActionsProps) {
  const sendRef = useRef<HTMLAnchorElement>(null);
  const highlighted = send.highlightId === guest.id;

  useEffect(() => {
    if (highlighted) sendRef.current?.focus();
  }, [highlighted]);

  return (
    <>
      <SendButton
        ref={sendRef}
        guestName={guest.name}
        href={send.buildHref(guest)}
        disabledReason={send.disabledReason}
        onSend={() => send.onSend(guest)}
        className={large ? "h-11 px-5 text-base" : undefined}
      />
      <CopyButton text={guest.link} label="Salin Link" className={large ? "h-11 px-4" : "h-8 px-3"} />
      {readOnly ? null : (
        <DropdownMenu
          label={`Aksi lain untuk ${guest.name}`}
          triggerClassName={large ? "size-11" : undefined}
          items={[
            { label: "Ubah", icon: Pencil, onSelect: () => onEdit(guest) },
            guest.sentAt
              ? { label: "Tandai belum dikirim", icon: CircleDashed, onSelect: () => send.onMark(guest, false) }
              : { label: "Tandai sudah dikirim", icon: CircleCheck, onSelect: () => send.onMark(guest, true) },
            { label: "Hapus", icon: Trash2, onSelect: () => onDelete(guest), destructive: true },
          ]}
        />
      )}
    </>
  );
}
