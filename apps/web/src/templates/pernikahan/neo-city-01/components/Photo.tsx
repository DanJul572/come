import type { Image } from "@come/shared";

interface PhotoProps {
  image: Image | null;
  alt: string;
  /** Shown instead of the photo while there is none (e.g. demo content), usually an initial. */
  fallback: string;
  className?: string;
}

/**
 * A photo from the invitation's media (served from /uploads), or a night-blue block with
 * the initial in neon display type when none was uploaded.
 */
export function Photo({ image, alt, fallback, className = "" }: PhotoProps) {
  if (image) {
    return <img src={image.url} alt={alt} loading="lazy" className={`size-full object-cover ${className}`} />;
  }
  return (
    <div role="img" aria-label={alt} className={`tpl-placeholder flex size-full items-center justify-center ${className}`}>
      <span className="tpl-display tpl-neon-text text-6xl">{fallback}</span>
    </div>
  );
}
