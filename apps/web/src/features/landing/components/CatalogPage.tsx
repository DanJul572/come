import { getServerEnv } from "@/shared/lib/server-env";
import { getCatalogResponse } from "../api/catalog.api";
import { readCatalogFilter } from "../lib/catalog";
import { getContactHref, getOrderHref } from "../lib/order";
import { CatalogBrowser } from "./Catalog";

export interface CatalogSearchParams {
  kategori?: string | string[] | undefined;
  gaya?: string | string[] | undefined;
}

/** `/katalog` (docs/features/18-katalog-gaya.md rules 12–18). Server component, read per request. */
export async function CatalogPage({ searchParams }: { searchParams: CatalogSearchParams }) {
  const { items: catalog, onlineOrder } = await getCatalogResponse();
  const { contactWhatsapp } = getServerEnv();
  const contactHref = getContactHref(contactWhatsapp);
  const items = catalog.map((template) => ({ ...template, orderHref: getOrderHref(template, { onlineOrder, contactWhatsapp }) }));

  return (
    <main className="mx-auto max-w-6xl px-5 pt-10 pb-16 sm:pt-16 sm:pb-24">
      <div className="mb-10 max-w-2xl">
        <p className="site-label">Katalog</p>
        <h1 className="mt-4 font-display text-[2.25rem] leading-[1.1] sm:text-5xl">Semua Template</h1>
        <span className="site-hairline mt-6" aria-hidden />
        <p className="mt-6 text-ink-soft">
          Saring menurut gaya, lalu buka demo untuk melihat tampilannya di ponsel, lengkap dengan musik dan RSVP.
        </p>
      </div>
      <CatalogBrowser items={items} filter={readCatalogFilter(items, searchParams)} contactHref={contactHref} />
    </main>
  );
}
