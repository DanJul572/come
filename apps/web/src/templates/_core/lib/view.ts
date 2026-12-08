import type { ViewContext } from "../types";

/** Greeting when nobody is named: the public page vs. demo/preview (fitur 07 §5). */
export const GENERIC_GUEST_NAME = "Bapak/Ibu/Saudara/i";
export const PLACEHOLDER_GUEST_NAME = "Nama Tamu";

/** The name to show in "Kepada Yth. …". React renders it as text, never as HTML. */
export function getGuestDisplayName(ctx: ViewContext): string {
  if (ctx.guest.name) return ctx.guest.name;
  return ctx.mode === "public" ? GENERIC_GUEST_NAME : PLACEHOLDER_GUEST_NAME;
}
