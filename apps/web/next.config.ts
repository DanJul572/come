import type { NextConfig } from "next";

/** Where the Express API listens, seen from the Next.js server (not from the browser). */
const apiInternalUrl = process.env["API_INTERNAL_URL"] ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // @come/shared is published as TypeScript source, so Next.js must compile it.
  transpilePackages: ["@come/shared"],
  /**
   * Development: the browser calls /api/... on port 3000 and Next.js forwards it to the
   * API on port 4000. Browser and API therefore look like ONE origin, exactly like in
   * production where Nginx routes /api/* to the API before requests reach Next.js
   * (docs/01-arsitektur.md §2). Same origin = no CORS setup, and the session cookie just works.
   *
   * /uploads/* (uploaded images) is served by the API until Nginx does it
   * (docs/features/05-media.md rule 10). The URLs stay the same once Nginx takes over.
   */
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${apiInternalUrl}/api/:path*` },
      { source: "/uploads/:path*", destination: `${apiInternalUrl}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
