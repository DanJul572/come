import type { Metadata } from "next";
import { NOT_FOUND_METADATA, StatusPage } from "@/features/invitation-view";

export const metadata: Metadata = NOT_FOUND_METADATA;

/**
 * Every 404 of the site: an unknown, draft or malformed invitation link, a wrong preview
 * token or demo template, and unknown URLs (questionnaire 07 B2). Neutral, not a template.
 */
export default function NotFound() {
  return <StatusPage kind="not-found" />;
}
