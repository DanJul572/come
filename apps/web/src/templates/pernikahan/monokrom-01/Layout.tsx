import { Bodoni_Moda, Manrope } from "next/font/google";
import type { LayoutProps } from "@/templates/_core";
import "./theme.css";

// Self-hosted by Next.js at build time: no request to Google from the guest's browser.
// preload: false because every template is in the same server bundle: with preloading on,
// each invitation page preloaded the fonts of ALL templates (unused, and a browser warning).
// The CSS variables are only set inside .tpl-monokrom-01, like the rest of the theme.
const display = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--tpl-monokrom-01-display",
  display: "swap",
  preload: false,
});

const sans = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--tpl-monokrom-01-sans",
  display: "swap",
  preload: false,
});

/** Page wrapper: the scoped theme class, the fonts and the centred mobile column. */
export function Layout({ children }: LayoutProps<"pernikahan">) {
  return (
    <div className={`tpl-monokrom-01 ${display.variable} ${sans.variable}`}>
      <main className="tpl-page">{children}</main>
    </div>
  );
}
