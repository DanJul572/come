import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCatalogTemplate, getOrderHref, isOnlineOrderOn } from "@/features/landing";
import { CheckoutPage } from "@/features/order";
import { getServerEnv } from "@/shared/lib/server-env";

export async function generateMetadata({ params }: PageProps<"/pesan/[template]">): Promise<Metadata> {
  const template = await getCatalogTemplate((await params).template);
  return { title: template ? `Pesan ${template.name}` : "Pesan undangan", robots: { index: false, follow: false } };
}

/**
 * /pesan/<template>: the online checkout (docs/features/16-pemesanan-online.md). Only for a
 * template in the catalog (rule 1). Without a payment gateway, "Pesan" goes to WhatsApp.
 */
export default async function PesanPage({ params }: PageProps<"/pesan/[template]">) {
  const [template, onlineOrder] = await Promise.all([getCatalogTemplate((await params).template), isOnlineOrderOn()]);
  if (!template) notFound();
  if (!onlineOrder)
    redirect(getOrderHref(template, { onlineOrder, contactWhatsapp: getServerEnv().contactWhatsapp }) ?? "/");
  return <CheckoutPage template={template} />;
}
