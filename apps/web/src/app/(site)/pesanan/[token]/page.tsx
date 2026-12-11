import type { Metadata } from "next";
import { OrderStatusView } from "@/features/order";

/**
 * Never indexed, and the token in the URL is never sent to another site as a referrer:
 * once paid, this page shows the portal link and PIN (docs/features/16-pemesanan-online.md §8).
 */
export const metadata: Metadata = {
  title: "Status pesanan",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** /pesanan/<token>: everything is loaded in the browser, which keeps checking the payment. */
export default async function PesananPage({ params }: PageProps<"/pesanan/[token]">) {
  const { token } = await params;
  return <OrderStatusView token={token} />;
}
