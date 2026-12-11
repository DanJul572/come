"use client";

import { useSlugCheck } from "../queries/useSlugCheck";

interface SlugStatusProps {
  id: string;
  slug: string;
  invitationId?: string;
  initialSlug?: string;
  /** Checked through the customer portal instead of the admin API (fitur 15). */
  portalToken?: string;
}

/** Live feedback under a slug input: the full link, and whether the slug can be used (rule 4). */
export function SlugStatus({ id, slug, invitationId, initialSlug, portalToken }: SlugStatusProps) {
  const check = useSlugCheck(slug, { invitationId, initialSlug, portalToken });
  const normalized = slug.trim().toLowerCase();

  return (
    <div id={id} className="space-y-0.5 text-sm" aria-live="polite">
      {normalized ? (
        <p className="break-all text-muted-foreground">
          Link: {typeof window === "undefined" ? "" : window.location.origin}/{normalized}
        </p>
      ) : null}
      {check.state === "checking" ? <p className="text-muted-foreground">Mengecek ketersediaan…</p> : null}
      {check.state === "available" ? <p className="text-green-700">Slug tersedia</p> : null}
      {check.state === "unavailable" ? <p className="text-destructive">{check.reason}</p> : null}
      {check.state === "error" ? (
        <p className="text-muted-foreground">Ketersediaan belum bisa dicek. Tetap akan dicek saat disimpan.</p>
      ) : null}
    </div>
  );
}
