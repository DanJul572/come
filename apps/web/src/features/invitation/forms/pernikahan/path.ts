import type { PernikahanContent } from "@come/shared";
import type { Path } from "react-hook-form";

/**
 * Checks a form name against the Pernikahan content type at compile time, so a typo
 * or a renamed field in @come/shared breaks the build instead of a field silently
 * writing to nowhere. Works for list items too: n(`acara.data.items.${index}.alamat`).
 */
export const n = (path: Path<PernikahanContent>) => path;
