import type { MetadataRoute } from "next";
import { getServerEnv } from "@/shared/lib/server-env";

/** Built per request: APP_URL is only known when the server runs, not at build time. */
export const dynamic = "force-dynamic";

/** docs/features/14-landing-katalog.md rule 10. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/kelola", "/preview", "/api"] },
    sitemap: `${getServerEnv().appOrigin}/sitemap.xml`,
  };
}
