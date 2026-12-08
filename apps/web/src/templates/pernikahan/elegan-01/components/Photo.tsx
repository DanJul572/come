import type { Image } from "@come/shared";

interface PhotoProps {
  image: Image | null;
  alt: string;
  /** Shown instead of the photo while there is none (e.g. demo content), usually an initial. */
  fallback: string;
  className?: string;
}

/**
 * A photo from the invitation's media (served from /uploads), or an ornamental
 * placeholder with the initial when the admin has not uploaded one.
 */
export function Photo({ image, alt, fallback, className = "" }: PhotoProps) {
  if (image) {
    return <img src={image.url} alt={alt} loading="lazy" className={`size-full object-cover ${className}`} />;
  }
  return (
    <div
      role="img"
      aria-label={alt}
      className={`flex size-full items-center justify-center bg-linear-to-b from-(--tpl-surface) to-(--tpl-gold-soft)/60 ${className}`}
    >
      <span className="tpl-script text-6xl">{fallback}</span>
    </div>
  );
}
