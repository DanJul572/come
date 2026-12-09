import type { ReactNode } from "react";

export type StatusKind = "not-found" | "inactive" | "ended" | "unavailable";

const MESSAGES: Record<StatusKind, string> = {
  "not-found": "Undangan tidak ditemukan. Periksa kembali link yang Anda terima.",
  inactive: "Undangan ini sedang tidak aktif.",
  ended: "Undangan ini sudah berakhir. Terima kasih atas doa dan perhatiannya.",
  unavailable: "Undangan sedang dalam perbaikan. Silakan buka kembali nanti.",
};

interface StatusPageProps {
  kind: StatusKind;
  /** e.g. "The Wedding of Budi & Ani"; not shown for "not-found". */
  title?: string | undefined;
}

/**
 * Neutral page instead of the invitation (docs/features/07-tampilan-undangan.md §6,
 * questionnaire 07 B2): not the template, no content, no music.
 */
export function StatusPage({ kind, title }: StatusPageProps) {
  return (
    <StatusShell>
      {title && kind !== "not-found" ? <h1 className="font-serif text-2xl text-stone-800">{title}</h1> : null}
      <p className="max-w-sm text-stone-600">{MESSAGES[kind]}</p>
    </StatusShell>
  );
}

function StatusShell({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-stone-50 p-6">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-10 fill-none stroke-stone-400 stroke-[1.5]">
          <path d="M3 7.5 12 13l9-5.5M4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11A1.5 1.5 0 0 1 4.5 5Z" />
        </svg>
        {children}
      </div>
    </main>
  );
}
