import { Crimson_Pro, Marcellus } from "next/font/google";
import type { LayoutProps } from "@/templates/_core";
import "./theme.css";

// Self-hosted by Next.js at build time: no request to Google from the guest's browser.
// The CSS variables are only set inside .tpl-wayang-01, like the rest of the theme.
const display = Marcellus({
  subsets: ["latin"],
  weight: "400",
  variable: "--tpl-wayang-01-display",
  display: "swap",
});

const serif = Crimson_Pro({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--tpl-wayang-01-serif",
  display: "swap",
});

/** Page wrapper: the scoped theme class, the fonts and the centred mobile column. */
export function Layout({ children }: LayoutProps<"pernikahan">) {
  return (
    <div className={`tpl-wayang-01 ${display.variable} ${serif.variable}`}>
      <main className="tpl-page">{children}</main>
    </div>
  );
}
