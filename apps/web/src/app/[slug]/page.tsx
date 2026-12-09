import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  InvitationPage,
  NOT_FOUND_METADATA,
  buildInvitationMetadata,
  firstParam,
  getPublicInvitation,
  readGuestNameParam,
  resolveSlugRoute,
  withQuery,
} from "@/features/invitation-view";
import { getServerEnv } from "@/shared/lib/server-env";

export async function generateMetadata({ params, searchParams }: PageProps<"/[slug]">): Promise<Metadata> {
  const route = resolveSlugRoute((await params).slug);
  if (route.kind !== "ok") return NOT_FOUND_METADATA;
  const result = await getPublicInvitation(route.slug, firstParam((await searchParams).g));
  if (!result) return NOT_FOUND_METADATA;
  return buildInvitationMetadata(result, getServerEnv().appOrigin, `/${route.slug}`);
}

/**
 * /<slug>?g=<kode> or ?to=<nama>: the invitation a guest opens
 * (docs/features/07-tampilan-undangan.md §4–§7). Always fresh data (rule 3).
 */
export default async function PublicInvitationPage({ params, searchParams }: PageProps<"/[slug]">) {
  const query = await searchParams;
  const route = resolveSlugRoute((await params).slug);
  if (route.kind === "not-found") notFound();
  if (route.kind === "redirect") permanentRedirect(withQuery(`/${route.slug}`, query));

  const result = await getPublicInvitation(route.slug, firstParam(query.g));
  if (!result) notFound();
  return <InvitationPage result={result} mode="public" freeName={readGuestNameParam(query.to)} />;
}
