import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  InvitationPage,
  NOT_FOUND_METADATA,
  buildInvitationMetadata,
  getDemoInvitation,
  readGuestNameParam,
} from "@/features/invitation-view";
import { DemoOrderBar, getCatalogTemplate, getOrderHref, isOnlineOrderOn } from "@/features/landing";
import { getServerEnv } from "@/shared/lib/server-env";

export async function generateMetadata({ params }: PageProps<"/demo/[template]">): Promise<Metadata> {
  const { template } = await params;
  const demo = await getDemoInvitation(template);
  if (!demo) return NOT_FOUND_METADATA;
  return buildInvitationMetadata(demo, getServerEnv().appOrigin, `/demo/${template}`);
}

/**
 * /demo/<template>?to=<nama>: the category's demo invitation (edited by the admin, fitur 04)
 * drawn with this template, with the DEMO ribbon; RSVP is simulated. Unknown template → 404.
 * A template that is for sale also gets the "Pesan template ini" bar (fitur 14 rule 7).
 */
export default async function DemoPage({ params, searchParams }: PageProps<"/demo/[template]">) {
  const { template } = await params;
  const [demo, forSale, onlineOrder] = await Promise.all([
    getDemoInvitation(template),
    getCatalogTemplate(template),
    isOnlineOrderOn(),
  ]);
  if (!demo) notFound();
  const orderHref = forSale ? getOrderHref(forSale, { onlineOrder, contactWhatsapp: getServerEnv().contactWhatsapp }) : null;
  return (
    <>
      <InvitationPage result={demo} mode="demo" freeName={readGuestNameParam((await searchParams).to)} />
      {forSale && orderHref ? <DemoOrderBar name={forSale.name} price={forSale.price} orderHref={orderHref} /> : null}
    </>
  );
}
