import { buildWaLink } from "@come/shared";
import { formatRupiah } from "@/shared/lib/format";

/** What getOrderHref needs to know about a template. */
export interface OrderableTemplate {
  name: string;
  price: number;
}

/**
 * Where every "Pesan" button goes (docs/features/14-landing-katalog.md rule 6). The ONLY
 * place that decides it: fitur 16 changes this function to return /pesan/<template>.
 *
 * Until then: the admin's WhatsApp with the template in the message, or null (no button)
 * when no contact number is configured.
 */
export function getOrderHref(template: OrderableTemplate, contactWhatsapp: string | null): string | null {
  if (!contactWhatsapp) return null;
  return buildWaLink(
    contactWhatsapp,
    `Halo, saya ingin memesan undangan digital dengan template ${template.name} (${formatRupiah(template.price)}).`,
  );
}

/** wa.me link to the admin for general questions, or null without a contact number. */
export function getContactHref(contactWhatsapp: string | null, text = "Halo, saya ingin bertanya tentang undangan digital."): string | null {
  return contactWhatsapp ? buildWaLink(contactWhatsapp, text) : null;
}
