import type { Image } from "@come/shared";

interface PhotoProps {
  image: Image | null;
  alt: string;
  /** Shown instead of the photo while there is none (e.g. demo content), usually an initial. */
  fallback: string;
  className?: string;
}

/**
 * A photo from the invitation's media (served from /uploads) in black and white, or a
 * light grey block with the initial in display type when none was uploaded.
 */
export function Photo({ image, alt, fallback, className = "" }: PhotoProps) {
  if (image) {
    return <img src={image.url} alt={alt} loading="lazy" className={`tpl-photo size-full object-cover ${className}`} />;
  }
  return (
    <div role="img" aria-label={alt} className={`flex size-full items-center justify-center bg-neutral-100 ${className}`}>
      <span className="tpl-display text-7xl text-neutral-400 italic">{fallback}</span>
    </div>
  );
}
