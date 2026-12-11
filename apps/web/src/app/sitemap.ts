import type { MetadataRoute } from "next";
import { SITEMAP_PATHS } from "@/features/landing";
import { getServerEnv } from "@/shared/lib/server-env";

/** Built per request: APP_URL is only known when the server runs, not at build time. */
export const dynamic = "force-dynamic";

/** docs/features/14-landing-katalog.md rule 10. */
export default function sitemap(): MetadataRoute.Sitemap {
  const { appOrigin } = getServerEnv();
  return SITEMAP_PATHS.map((path) => ({ url: `${appOrigin}${path}` }));
}
