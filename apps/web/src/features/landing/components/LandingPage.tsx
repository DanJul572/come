import { getServerEnv } from "@/shared/lib/server-env";
import { getCatalogResponse } from "../api/catalog.api";
import { getContactHref, getOrderHref } from "../lib/order";
import { FeaturedCatalog } from "./Catalog";
import { CatalogSection, ContactCta, Faq, Features, Hero, HowItWorks } from "./LandingSections";

/** The landing page `/` (docs/features/14-landing-katalog.md §8). Server component. */
export async function LandingPage() {
  const { items: catalog, onlineOrder } = await getCatalogResponse();
  const { contactWhatsapp } = getServerEnv();
  const contactHref = getContactHref(contactWhatsapp);
  const items = catalog.map((template) => ({ ...template, orderHref: getOrderHref(template, { onlineOrder, contactWhatsapp }) }));

  return (
    <main>
      <Hero catalog={catalog} />
      <CatalogSection>
        <FeaturedCatalog items={items} contactHref={contactHref} />
      </CatalogSection>
      <HowItWorks />
      <Features />
      <Faq />
      <ContactCta contactHref={contactHref} />
    </main>
  );
}
