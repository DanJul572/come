import type { SectionSummary } from "@come/shared";
import { Badge } from "@/shared/ui/badge";

/** Read-only list of a category's sections, in the order of the admin form. */
export function SectionList({ sections }: { sections: SectionSummary[] }) {
  return (
    <ol className="divide-y">
      {sections.map((section, index) => (
        <li key={section.key} className="flex gap-3 py-3 first:pt-0 last:pb-0">
          <span className="w-6 shrink-0 text-right text-sm text-muted-foreground tabular-nums">{index + 1}.</span>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{section.label}</span>
              <code className="text-xs text-muted-foreground">{section.key}</code>
            </div>
            {section.description ? <p className="text-sm text-muted-foreground">{section.description}</p> : null}
          </div>
          <div className="flex shrink-0 flex-wrap items-start justify-end gap-1">
            {section.required ? (
              <Badge>Wajib aktif</Badge>
            ) : (
              <Badge variant={section.defaultEnabled ? "secondary" : "outline"}>
                {section.defaultEnabled ? "Aktif default" : "Nonaktif default"}
              </Badge>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
