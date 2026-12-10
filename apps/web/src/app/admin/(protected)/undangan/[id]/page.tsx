import type { Metadata } from "next";
import { InvitationDetailView } from "@/features/invitation";

export const metadata: Metadata = { title: "Undangan" };

export default async function InvitationDetailPage({ params, searchParams }: PageProps<"/admin/undangan/[id]">) {
  const { id } = await params;
  const { tab } = await searchParams;
  return <InvitationDetailView id={id} initialTab={typeof tab === "string" ? tab : undefined} />;
}
