import type { ReactNode } from "react";

/**
 * The centred card of the screens before the portal opens: PIN form, closed, not found.
 * Sized for a phone first (docs/features/11-portal-customer.md C5).
 */
export function PortalCard({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-start justify-center bg-muted/40 px-4 pt-[12vh] pb-8 sm:items-center sm:pt-8">
      <div className="w-full max-w-sm space-y-6 rounded-2xl border bg-background p-5 shadow-sm sm:p-6">
        <div className="space-y-2 text-center">
          <h1 className="text-xl font-semibold">{title}</h1>
          {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {children}
      </div>
    </main>
  );
}
