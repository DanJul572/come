// Public surface of the landing feature (fitur 14, 18): the landing page `/`, /katalog, the info pages,
// the order bar and template switcher of the demo page, robots/sitemap data. Pages import
// ONLY from here.
export { getCatalog, getCatalogTemplate, isOnlineOrderOn } from "./api/catalog.api";
export { DemoOrderBar } from "./components/DemoOrderBar";
export { DemoTemplateSwitcher } from "./components/DemoTemplateSwitcher";
export { ContactPage, RefundPage, TermsPage } from "./components/InfoContents";
export { CatalogPage } from "./components/CatalogPage";
export { LandingPage } from "./components/LandingPage";
export { SiteShell } from "./components/SiteShell";
export { CATALOG_METADATA, SITEMAP_PATHS, buildLandingMetadata } from "./lib/metadata";
export { getContactHref, getOrderHref } from "./lib/order";
