import type { ReactNode } from "react";
import { SiteShell } from "@/features/landing";

/**
 * Rendered per request: the header, footer and info pages read the contact number from
 * the server environment, which is not known at build time.
 */
export const dynamic = "force-dynamic";

/** Landing page and info pages (fitur 14): shared header, footer and fonts. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
