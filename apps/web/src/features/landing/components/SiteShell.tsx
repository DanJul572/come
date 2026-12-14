import { Bodoni_Moda, Manrope } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import { getServerEnv } from "@/shared/lib/server-env";
import { getContactHref } from "../lib/order";

// Self-hosted by Next.js at build time, like the templates' fonts. Same pair as Hitam Putih.
const display = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--site-display",
  display: "swap",
});
const sans = Manrope({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--site-sans", display: "swap" });

export const SITE_NAME = "Datengin";

/** Footer links of every site page (docs/features/14-landing-katalog.md §8). */
const INFO_LINKS = [
  { href: "/syarat-ketentuan", label: "Syarat & Ketentuan" },
  { href: "/kebijakan-refund", label: "Kebijakan Refund" },
  { href: "/kontak", label: "Kontak" },
] as const;

/**
 * Frame of the landing page, the info pages, the checkout and the order page: fonts,
 * the black-and-white theme (.site-mono in globals.css), header and footer. Server
 * component (reads the contact number from the server environment).
 */
export function SiteShell({ children }: { children: ReactNode }) {
  const contactHref = getContactHref(getServerEnv().contactWhatsapp);
  return (
    <div
      className={`${display.variable} ${sans.variable} site-mono flex min-h-dvh flex-col bg-paper font-site text-ink`}
    >
      <header className="sticky top-0 z-30 border-b border-ink bg-paper/95 backdrop-blur">
        {/* Phones (≥ 320 px) get a smaller logo, tighter links and an icon-only "Hubungi" so
            the header never overflows the screen width. */}
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:gap-4">
          <Link
            href="/"
            className="shrink-0 font-display text-xl tracking-[0.12em] uppercase sm:text-2xl sm:tracking-[0.18em]"
          >
            {SITE_NAME}
          </Link>
          <nav className="flex min-w-0 items-center gap-1 sm:gap-2">
            <Link
              href="/#template"
              className="px-2 py-3 text-[0.6875rem] font-semibold tracking-[0.2em] uppercase hover:underline hover:underline-offset-4 sm:px-3 sm:tracking-[0.28em]"
            >
              Template
            </Link>
            {contactHref ? (
              <a
                href={contactHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Hubungi kami lewat WhatsApp"
                className="site-button site-button--solid site-button--sm min-w-11 shrink-0"
              >
                <MessageCircle className="size-4" />
                <span className="max-sm:sr-only">Hubungi</span>
              </a>
            ) : null}
          </nav>
        </div>
      </header>

      <div className="flex-1">{children}</div>

      <footer className="site-invert bg-ink text-paper">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-12 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-display text-3xl tracking-[0.18em] uppercase">{SITE_NAME}</p>
            <p className="mt-2 max-w-xs text-sm text-paper/60">Undangan digital pernikahan, dikirim lewat WhatsApp.</p>
          </div>
          <nav className="flex flex-col gap-1 sm:flex-row sm:gap-6">
            {INFO_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="py-1.5 text-[0.6875rem] tracking-[0.24em] text-paper/70 uppercase hover:text-paper"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="border-t border-paper/20 px-5 py-5 text-center text-[0.625rem] tracking-[0.24em] text-paper/50 uppercase">
          © {new Date().getFullYear()} {SITE_NAME}. Semua hak dilindungi.
        </p>
      </footer>
    </div>
  );
}
