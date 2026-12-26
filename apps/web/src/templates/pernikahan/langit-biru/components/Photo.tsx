import type { Image } from "@come/shared";

interface PhotoProps {
  image: Image | null;
  alt: string;
  /** Shown instead of the photo while there is none (e.g. demo content), usually an initial. */
  fallback: string;
}

/**
 * A photo from the invitation's media (served from /uploads), or a flat sky with its
 * horizon and the initial when none was uploaded.
 */
export function Photo({ image, alt, fallback }: PhotoProps) {
  if (image) return <img src={image.url} alt={alt} loading="lazy" className="size-full object-cover" />;
  return (
    <div role="img" aria-label={alt} className="tpl-no-photo flex size-full items-center justify-center">
      <span className="tpl-display text-7xl text-(--tpl-paper)">{fallback}</span>
    </div>
  );
}
