import type { Metadata } from "next";
import { InvitationDetailView } from "@/features/invitation";

export const metadata: Metadata = { title: "Undangan" };

export default async function InvitationDetailPage({ params }: PageProps<"/admin/undangan/[id]">) {
  const { id } = await params;
  return <InvitationDetailView id={id} />;
}
