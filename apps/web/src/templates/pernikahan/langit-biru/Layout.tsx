import { Josefin_Sans, Mulish } from "next/font/google";
import type { LayoutProps } from "@/templates/_core";
import "./theme.css";

// Self-hosted by Next.js at build time: no request to Google from the guest's browser.
// preload: false because every template is in the same server bundle: with preloading on,
// each invitation page preloaded the fonts of ALL templates (unused, and a browser warning).
// The CSS variables are only set inside .tpl-langit-biru, like the rest of the theme.
const display = Josefin_Sans({
  subsets: ["latin"],
  weight: ["300", "400"],
  variable: "--tpl-langit-biru-display",
  display: "swap",
  preload: false,
});

const sans = Mulish({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--tpl-langit-biru-sans",
  display: "swap",
  preload: false,
});

/** Page wrapper: the scoped theme class, the fonts and the centred mobile column. */
export function Layout({ children }: LayoutProps<"pernikahan">) {
  return (
    <div className={`tpl-langit-biru ${display.variable} ${sans.variable}`}>
      <main className="tpl-page">{children}</main>
    </div>
  );
}
