import type { Metadata } from "next";
import { CreateInvitationWizard } from "@/features/invitation";

export const metadata: Metadata = { title: "Buat Undangan" };

export default function NewInvitationPage() {
  return <CreateInvitationWizard />;
}
