import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";

/** One block of the Ringkasan page: a title and a list (or an empty text). */
export function SummarySection({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <CardHeader className="p-4 pb-2 sm:px-6">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-4 pt-0 sm:px-6">{children}</CardContent>
    </Card>
  );
}

/**
 * One invitation in a list: what it is on the left, its buttons on the right. On narrow
 * screens the buttons move under the text, so nothing scrolls sideways (§8).
 */
export function SummaryRow({ children, actions }: { children: ReactNode; actions: ReactNode }) {
  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0 space-y-0.5">{children}</div>
      <div className="flex shrink-0 gap-2">{actions}</div>
    </li>
  );
}

export function SummaryList({ children }: { children: ReactNode }) {
  return <ul className="divide-y">{children}</ul>;
}

export function EmptyText({ children }: { children: ReactNode }) {
  return <p className="py-2 text-sm text-muted-foreground">{children}</p>;
}

/** The title, or "Belum ada judul" while the content has no names yet. */
export function InvitationTitle({ title }: { title: string }) {
  return (
    <p className="truncate font-medium">
      {title || <span className="font-normal text-muted-foreground italic">Belum ada judul</span>}
    </p>
  );
}

/** Small muted line under the title; empty parts are left out. */
export function MetaLine({ parts }: { parts: (string | null | undefined)[] }) {
  const shown = parts.filter((part): part is string => Boolean(part));
  return <p className="text-sm break-words text-muted-foreground">{shown.join(" · ")}</p>;
}
