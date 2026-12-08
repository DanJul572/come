import type { ReactNode } from "react";

interface MapsButtonProps {
  /** acara.linkMaps: already checked to be a Google Maps link by the category schema. */
  url: string;
  className?: string;
  children?: ReactNode;
}

/** Opens the location in a new tab (fitur 07 §8.7). Renders nothing without a link. */
export function MapsButton({ url, className, children = "Buka Google Maps" }: MapsButtonProps) {
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}
