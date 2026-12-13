import type { ReactNode } from "react";

/**
 * Text page (Syarat & Ketentuan, Kebijakan Refund, Kontak) inside the SiteShell
 * (docs/features/14-landing-katalog.md §8). Plain HTML children get readable styles here.
 */
export function InfoPage({ title, updated, children }: { title: string; updated?: string; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
      <p className="site-label">Informasi</p>
      <h1 className="mt-4 font-display text-4xl leading-[1.1] sm:text-5xl">{title}</h1>
      {updated ? <p className="mt-3 text-sm text-ink-soft">Terakhir diperbarui: {updated}</p> : null}
      <span className="site-hairline mt-6" aria-hidden />
      <div className="mt-10 space-y-4 leading-relaxed text-ink/90 [&_a]:font-medium [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-4 [&_h2]:pt-4 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:text-ink [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
    </main>
  );
}
