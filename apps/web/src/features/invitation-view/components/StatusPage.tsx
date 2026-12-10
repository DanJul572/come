import { Mail } from "lucide-react";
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
        <Mail className="size-10 text-stone-400" strokeWidth={1.5} />
        {children}
      </div>
    </main>
  );
}
