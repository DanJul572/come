import { Barlow, DM_Serif_Display } from "next/font/google";
import type { LayoutProps } from "@/templates/_core";
import "./theme.css";

// Self-hosted by Next.js at build time: no request to Google from the guest's browser.
// The CSS variables are only set inside .tpl-gunung-01, like the rest of the theme.
const display = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--tpl-gunung-01-display",
  display: "swap",
});

const sans = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--tpl-gunung-01-sans",
  display: "swap",
});

/** Page wrapper: the scoped theme class, the fonts and the centred mobile column. */
export function Layout({ children }: LayoutProps<"pernikahan">) {
  return (
    <div className={`tpl-gunung-01 ${display.variable} ${sans.variable}`}>
      <main className="tpl-page">{children}</main>
    </div>
  );
}
