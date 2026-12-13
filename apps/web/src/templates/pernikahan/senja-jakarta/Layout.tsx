import { Big_Shoulders, Plus_Jakarta_Sans } from "next/font/google";
import type { LayoutProps } from "@/templates/_core";
import "./theme.css";

// Self-hosted by Next.js at build time: no request to Google from the guest's browser.
// Plus Jakarta Sans was drawn for the city of Jakarta; Big Shoulders is a tall, narrow
// face like the lettering on city signs. The CSS variables only exist inside
// .tpl-senja-jakarta, like the rest of the theme.
const display = Big_Shoulders({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--tpl-senja-jakarta-display",
  display: "swap",
});

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--tpl-senja-jakarta-sans",
  display: "swap",
});

/** Page wrapper: the scoped theme class, the fonts and the centred mobile column. */
export function Layout({ children }: LayoutProps<"pernikahan">) {
  return (
    <div className={`tpl-senja-jakarta ${display.variable} ${sans.variable}`}>
      <main className="tpl-page">{children}</main>
    </div>
  );
}
