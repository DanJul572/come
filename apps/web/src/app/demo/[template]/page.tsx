import { getTemplateMeta } from "@come/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  InvitationPage,
  NOT_FOUND_METADATA,
  buildInvitationMetadata,
  getDemoInvitation,
  readGuestNameParam,
} from "@/features/invitation-view";
import { DemoOrderBar, DemoTemplateSwitcher, getCatalog, getOrderHref, isOnlineOrderOn } from "@/features/landing";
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
 * A template that is for sale also gets the "Pesan template ini" bar (fitur 14 rule 7), and
 * every demo gets "Template lain" to open the demo of another template of the same category.
 */
export default async function DemoPage({ params, searchParams }: PageProps<"/demo/[template]">) {
  const { template } = await params;
  const [demo, catalog, onlineOrder] = await Promise.all([getDemoInvitation(template), getCatalog(), isOnlineOrderOn()]);
  if (!demo) notFound();
  const forSale = catalog.find((item) => item.slug === template) ?? null;
  const orderHref = forSale ? getOrderHref(forSale, { onlineOrder, contactWhatsapp: getServerEnv().contactWhatsapp }) : null;
  // The demo content belongs to one category, so only its templates can draw it.
  const categoryCode = getTemplateMeta(template)?.categoryCode;
  const freeName = readGuestNameParam((await searchParams).to);
  return (
    <>
      <InvitationPage result={demo} mode="demo" freeName={freeName} />
      <DemoTemplateSwitcher
        current={template}
        templates={catalog.filter((item) => item.categoryCode === categoryCode)}
        guestName={freeName}
      />
      {forSale && orderHref ? <DemoOrderBar name={forSale.name} price={forSale.price} orderHref={orderHref} /> : null}
    </>
  );
}
