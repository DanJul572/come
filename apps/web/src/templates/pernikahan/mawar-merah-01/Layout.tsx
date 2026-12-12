import { Gilda_Display, Lora, Pinyon_Script } from "next/font/google";
import type { LayoutProps } from "@/templates/_core";
import "./theme.css";

// Self-hosted by Next.js at build time: no request to Google from the guest's browser.
// The CSS variables are only set inside .tpl-mawar-merah-01, like the rest of the theme.
const display = Gilda_Display({
  subsets: ["latin"],
  weight: "400",
  variable: "--tpl-mawar-merah-01-display",
  display: "swap",
});

const script = Pinyon_Script({
  subsets: ["latin"],
  weight: "400",
  variable: "--tpl-mawar-merah-01-script",
  display: "swap",
});

const serif = Lora({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--tpl-mawar-merah-01-serif",
  display: "swap",
});

/** Page wrapper: the scoped theme class, the fonts and the centred mobile column. */
export function Layout({ children }: LayoutProps<"pernikahan">) {
  return (
    <div className={`tpl-mawar-merah-01 ${display.variable} ${script.variable} ${serif.variable}`}>
      <main className="tpl-page">{children}</main>
    </div>
  );
}
