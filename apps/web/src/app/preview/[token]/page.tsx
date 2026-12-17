import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  InvitationPage,
  NOT_FOUND_METADATA,
  buildInvitationMetadata,
  getPreviewInvitation,
  readGuestNameParam,
} from "@/features/invitation-view";
import { getServerEnv } from "@/shared/lib/server-env";

export async function generateMetadata({ params }: PageProps<"/preview/[token]">): Promise<Metadata> {
  const { token } = await params;
  const result = await getPreviewInvitation(token);
  if (!result) return NOT_FOUND_METADATA;
  // Questionnaire 07 C2: the same preview a guest will see later.
  return buildInvitationMetadata(result, getServerEnv().appOrigin, `/preview/${token}`);
}

/**
 * /preview/<token>?to=<nama>: the customer checks the invitation in any status, with the
 * PREVIEW ribbon; RSVP is simulated (docs/features/07-tampilan-undangan.md §4, §6).
 */
export default async function PreviewPage({ params, searchParams }: PageProps<"/preview/[token]">) {
  const { token } = await params;
  const result = await getPreviewInvitation(token);
  if (!result) notFound();
  return (
    <InvitationPage
      result={result}
      mode="preview"
      freeName={readGuestNameParam((await searchParams).to)}
      previewToken={token}
    />
  );
}
