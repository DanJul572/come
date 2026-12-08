import { getTemplateMeta } from "@come/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModeRibbon, getDemoView, readGuestNameParam } from "@/features/invitation-view";
import { InvitationRenderer } from "@/templates/_core/InvitationRenderer";

export async function generateMetadata({ params }: PageProps<"/demo/[template]">): Promise<Metadata> {
  const { template } = await params;
  const meta = getTemplateMeta(template);
  return {
    title: meta ? `Demo ${meta.name}` : "Template tidak ditemukan",
    // Demo pages are shared by link only and must not appear in search results.
    robots: { index: false, follow: false },
  };
}

/** /demo/<template>?to=<nama>: the template filled with the category's demo content. */
export default async function DemoPage({ params, searchParams }: PageProps<"/demo/[template]">) {
  const { template } = await params;
  const { to } = await searchParams;
  const demo = await getDemoView(template, readGuestNameParam(to));
  if (!demo) notFound();

  return (
    <>
      <ModeRibbon mode="demo" />
      <InvitationRenderer template={demo.template} content={demo.content} ctx={demo.ctx} music={null} />
    </>
  );
}
