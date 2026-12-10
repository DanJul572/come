import { buildWaLink, renderMessage } from "@come/shared";
import { useCallback } from "react";
import type { WhatsappScope } from "../api/whatsapp.api";
import { useWaMessage } from "../queries/useWaMessage";

export interface WaRecipient {
  name: string;
  /** Normalized, e.g. 6281234567890. */
  phone: string;
  /** The personal link https://domain.com/<slug>?g=<code>. */
  link: string;
}

/**
 * Builds each guest's wa.me link in the browser (docs/features/10-whatsapp.md rule 10)
 * from the same message and values as the preview. `build` gives null until the message
 * has loaded, so the Kirim button stays disabled meanwhile (rule 12).
 */
export function useWaLinkBuilder(scope: WhatsappScope) {
  const message = useWaMessage(scope);
  const detail = message.data;
  const build = useCallback(
    (guest: WaRecipient): string | null =>
      detail
        ? buildWaLink(
            guest.phone,
            renderMessage(detail.message, { guestName: guest.name, link: guest.link, ...detail.context }),
          )
        : null,
    [detail],
  );
  return { build, isError: message.isError };
}
