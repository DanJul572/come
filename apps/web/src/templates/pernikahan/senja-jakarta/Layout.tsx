import { Big_Shoulders, Plus_Jakarta_Sans } from "next/font/google";
import type { LayoutProps } from "@/templates/_core";
import "./theme.css";

// Self-hosted by Next.js at build time: no request to Google from the guest's browser.
// preload: false because every template is in the same server bundle: with preloading on,
// each invitation page preloaded the fonts of ALL templates (unused, and a browser warning).
// Plus Jakarta Sans was drawn for the city of Jakarta; Big Shoulders is a tall, narrow
// face like the lettering on city signs. The CSS variables only exist inside
// .tpl-senja-jakarta, like the rest of the theme.
const display = Big_Shoulders({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--tpl-senja-jakarta-display",
  display: "swap",
  preload: false,
  // Next.js has no size metrics for Big Shoulders, so it cannot generate an adjusted
  // fallback face (and warns at every build). Use the plain stack of theme.css instead.
  adjustFontFallback: false,
  fallback: ["Arial Narrow", "Arial", "sans-serif"],
});

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--tpl-senja-jakarta-sans",
  display: "swap",
  preload: false,
});

/** Page wrapper: the scoped theme class, the fonts and the centred mobile column. */
export function Layout({ children }: LayoutProps<"pernikahan">) {
  return (
    <div className={`tpl-senja-jakarta ${display.variable} ${sans.variable}`}>
      <main className="tpl-page">{children}</main>
    </div>
  );
}
