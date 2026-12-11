import type { Metadata } from "next";
import { LandingPage, buildLandingMetadata, getCatalog } from "@/features/landing";
import { getServerEnv } from "@/shared/lib/server-env";

export async function generateMetadata(): Promise<Metadata> {
  return buildLandingMetadata(await getCatalog(), getServerEnv().appOrigin);
}

/** `/`: landing page with the template catalog (docs/features/14-landing-katalog.md). */
export default function HomePage() {
  return <LandingPage />;
}
