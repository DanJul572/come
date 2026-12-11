import { Cormorant_Garamond, Jost } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import { getServerEnv } from "@/shared/lib/server-env";
import { getContactHref } from "../lib/order";

// Self-hosted by Next.js at build time, like the templates' fonts.
const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600"], variable: "--site-display", display: "swap" });
const sans = Jost({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--site-sans", display: "swap" });

export const SITE_NAME = "Come";

/** Footer links of every site page (docs/features/14-landing-katalog.md §8). */
const INFO_LINKS = [
  { href: "/syarat-ketentuan", label: "Syarat & Ketentuan" },
  { href: "/kebijakan-refund", label: "Kebijakan Refund" },
  { href: "/kontak", label: "Kontak" },
] as const;

/**
 * Frame of the landing page and the info pages: fonts, warm background, header and
 * footer. Server component (reads the contact number from the server environment).
 */
export function SiteShell({ children }: { children: ReactNode }) {
  const contactHref = getContactHref(getServerEnv().contactWhatsapp);
  return (
    <div className={`${display.variable} ${sans.variable} flex min-h-dvh flex-col bg-sand font-site text-ink`}>
      <header className="sticky top-0 z-30 border-b border-line/80 bg-sand/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5">
          <Link href="/" className="font-display text-2xl font-semibold tracking-wide">
            {SITE_NAME}
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            <Link href="/#template" className="rounded-full px-3 py-2.5 hover:bg-sand-deep">
              Template
            </Link>
            {contactHref ? (
              <a
                href={contactHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 font-medium text-sand hover:bg-ink/85"
              >
                <MessageCircle className="size-4" />
                <span>Hubungi</span>
              </a>
            ) : null}
          </nav>
        </div>
      </header>

      <div className="flex-1">{children}</div>

      <footer className="border-t border-line bg-sand-deep">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-display text-2xl font-semibold">{SITE_NAME}</p>
            <p className="mt-1 max-w-xs text-sm text-ink-soft">Undangan digital pernikahan, dikirim lewat WhatsApp.</p>
          </div>
          <nav className="flex flex-col gap-1 text-sm sm:flex-row sm:gap-5">
            {INFO_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className="py-1.5 text-ink-soft hover:text-ink">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="border-t border-line px-5 py-4 text-center text-xs text-ink-soft">
          © {new Date().getFullYear()} {SITE_NAME}. Semua hak dilindungi.
        </p>
      </footer>
    </div>
  );
}
