import type { Metadata, Viewport } from "next";
import { PORTAL_TITLE } from "@come/shared";
import { PortalScreen } from "@/features/customer-portal";

/**
 * Never indexed, and the token in the URL is never sent to another site as a referrer
 * (docs/features/11-portal-customer.md §8).
 */
export const metadata: Metadata = {
  title: PORTAL_TITLE,
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** viewport-fit=cover: the tab bar reaches the bottom edge, with env(safe-area-inset-bottom) inside it. */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

/**
 * /kelola/<token>: the customer portal. Everything is loaded in the browser through
 * /api/portal/<token>, where the portal cookie is sent; this page only passes the token
 * and the tab from the URL.
 */
export default async function PortalPage({ params, searchParams }: PageProps<"/kelola/[token]">) {
  const { token } = await params;
  const { tab } = await searchParams;
  return <PortalScreen token={token} initialTab={typeof tab === "string" ? tab : undefined} />;
}
