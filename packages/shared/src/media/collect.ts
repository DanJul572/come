import type { Image } from "../categories/types";

/** An image found in content, with the path the form uses for its field. */
export interface ContentImage {
  /** Dot path without "data", like ContentIssue.path, e.g. "galeri.foto.0" or "mempelai.pria.foto". */
  path: string;
  /** Section key, the first part of the path. */
  section: string;
  image: Image;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Exactly the stored image shape: { mediaId: string, url: string }. */
export function isImageValue(value: unknown): value is Image {
  return isPlainObject(value) && typeof value["mediaId"] === "string" && typeof value["url"] === "string";
}

/**
 * Every image in `invitations.content` (docs/features/05-media.md rule 14). The content is
 * walked GENERICALLY, without knowing the category's fields, so a new category or field
 * never needs extra code here. Disabled sections are included: their data is kept and
 * may be enabled again, so their images are still in use.
 */
export function collectImages(content: unknown): ContentImage[] {
  const found: ContentImage[] = [];
  if (!isPlainObject(content)) return found;

  const walk = (value: unknown, section: string, path: string[]): void => {
    if (isImageValue(value)) {
      found.push({ path: [section, ...path].join("."), section, image: value });
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, section, [...path, String(index)]));
      return;
    }
    if (isPlainObject(value)) {
      for (const [key, child] of Object.entries(value)) walk(child, section, [...path, key]);
    }
  };

  for (const [section, entry] of Object.entries(content)) {
    if (isPlainObject(entry)) walk(entry["data"], section, []);
  }
  return found;
}

/** The distinct media ids used by the content. */
export function collectMediaIds(content: unknown): string[] {
  return [...new Set(collectImages(content).map(({ image }) => image.mediaId))];
}

/** A copy of the content with every image's url replaced by `urlOf(mediaId)`. */
export function rewriteImageUrls<T>(content: T, urlOf: (mediaId: string) => string): T {
  const rewrite = (value: unknown): unknown => {
    if (isImageValue(value)) return { ...value, url: urlOf(value.mediaId) };
    if (Array.isArray(value)) return value.map(rewrite);
    if (isPlainObject(value)) return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, rewrite(child)]));
    return value;
  };
  return rewrite(content) as T;
}
