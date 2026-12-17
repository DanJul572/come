import { EB_Garamond, Italiana } from "next/font/google";
import type { LayoutProps } from "@/templates/_core";
import "./theme.css";

// Self-hosted by Next.js at build time: no request to Google from the guest's browser.
// preload: false because every template is in the same server bundle: with preloading on,
// each invitation page preloaded the fonts of ALL templates (unused, and a browser warning).
// The CSS variables are only set inside .tpl-sutra-merona, like the rest of the theme.
const display = Italiana({
  subsets: ["latin"],
  weight: "400",
  variable: "--tpl-sutra-merona-display",
  display: "swap",
  preload: false,
});

const serif = EB_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--tpl-sutra-merona-serif",
  display: "swap",
  preload: false,
});

/** Page wrapper: the scoped theme class, the fonts and the centred mobile column. */
export function Layout({ children }: LayoutProps<"pernikahan">) {
  return (
    <div className={`tpl-sutra-merona ${display.variable} ${serif.variable}`}>
      <main className="tpl-page">{children}</main>
    </div>
  );
}
