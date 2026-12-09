import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  InvitationPage,
  NOT_FOUND_METADATA,
  buildInvitationMetadata,
  getDemoInvitation,
  readGuestNameParam,
} from "@/features/invitation-view";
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
 */
export default async function DemoPage({ params, searchParams }: PageProps<"/demo/[template]">) {
  const { template } = await params;
  const demo = await getDemoInvitation(template);
  if (!demo) notFound();
  return <InvitationPage result={demo} mode="demo" freeName={readGuestNameParam((await searchParams).to)} />;
}
