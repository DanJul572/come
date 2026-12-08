import type { Metadata } from "next";
import { InvitationTable } from "@/features/invitation";

export const metadata: Metadata = { title: "Undangan" };

export default function InvitationsPage() {
  return <InvitationTable />;
}
