import type { Image } from "@come/shared";

interface PhotoProps {
  image: Image | null;
  alt: string;
  /** Shown instead of the photo while there is none (e.g. demo content), usually an initial. */
  fallback: string;
  className?: string;
}

/**
 * A photo from the invitation's media (served from /uploads), or a plain block with
 * the initial in display type when the admin has not uploaded one.
 */
export function Photo({ image, alt, fallback, className = "" }: PhotoProps) {
  if (image) {
    return <img src={image.url} alt={alt} loading="lazy" className={`size-full object-cover ${className}`} />;
  }
  return (
    <div
      role="img"
      aria-label={alt}
      className={`flex size-full items-center justify-center bg-(--tpl-surface) ${className}`}
    >
      <span className="tpl-display text-8xl text-(--tpl-accent) italic">{fallback}</span>
    </div>
  );
}
