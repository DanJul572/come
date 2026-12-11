import { buildWaLink } from "@come/shared";
import { formatRupiah } from "@/shared/lib/format";

/** What getOrderHref needs to know about a template. */
export interface OrderableTemplate {
  slug: string;
  name: string;
  price: number;
}

export interface OrderOptions {
  /** The API has a payment gateway (CatalogResponse.onlineOrder). */
  onlineOrder: boolean;
  contactWhatsapp: string | null;
}

/**
 * Where every "Pesan" button goes (docs/features/14-landing-katalog.md rule 6,
 * docs/features/16-pemesanan-online.md): the ONLY place that decides it.
 *
 * With online ordering: the checkout /pesan/<template>. Without (no gateway set up): the
 * admin's WhatsApp with the template in the message, or null (no button) when no contact
 * number is configured either.
 */
export function getOrderHref(template: OrderableTemplate, { onlineOrder, contactWhatsapp }: OrderOptions): string | null {
  if (onlineOrder) return `/pesan/${encodeURIComponent(template.slug)}`;
  if (!contactWhatsapp) return null;
  return buildWaLink(
    contactWhatsapp,
    `Halo, saya ingin memesan undangan digital dengan template ${template.name} (${formatRupiah(template.price)}).`,
  );
}

/** The checkout opens in the same tab; WhatsApp in a new one. */
export function orderLinkProps(href: string): { href: string; target?: string; rel?: string } {
  return href.startsWith("/") ? { href } : { href, target: "_blank", rel: "noopener noreferrer" };
}

/** wa.me link to the admin for general questions, or null without a contact number. */
export function getContactHref(contactWhatsapp: string | null, text = "Halo, saya ingin bertanya tentang undangan digital."): string | null {
  return contactWhatsapp ? buildWaLink(contactWhatsapp, text) : null;
}
