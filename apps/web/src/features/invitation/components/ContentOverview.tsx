"use client";

import type { InvitationDetail } from "@come/shared";
import { useCategory } from "@/features/category";
import { Alert } from "@/shared/ui/alert";
import { Badge } from "@/shared/ui/badge";
import { Card, CardContent } from "@/shared/ui/card";
import { LoadError } from "@/shared/ui/load-error";

/**
 * Tab "Konten" until the content editor exists (tahap 04b): which sections are on or
 * off. The editor replaces this component.
 */
export function ContentOverview({ invitation }: { invitation: InvitationDetail }) {
  const category = useCategory(invitation.categoryCode);

  return (
    <div className="space-y-4">
      <Alert variant="warning">
        Form pengisian konten per section sedang dibuat. Untuk sementara, tab ini hanya menampilkan section mana yang
        aktif. Undangan baru berisi nilai awal kategori dan belum bisa diaktifkan sampai kontennya diisi.
      </Alert>
      {category.isError ? <LoadError message={category.error.message} onRetry={() => void category.refetch()} /> : null}
      {category.isSuccess ? (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y">
              {category.data.sections.map((section) => {
                const enabled = invitation.content[section.key]?.enabled ?? false;
                return (
                  <li key={section.key} className="flex items-center justify-between gap-4 px-6 py-3">
                    <div>
                      <p className="font-medium">{section.label}</p>
                      {section.description ? <p className="text-sm text-muted-foreground">{section.description}</p> : null}
                    </div>
                    <div className="flex shrink-0 gap-2">
                      {section.required ? <Badge variant="outline">Wajib</Badge> : null}
                      <Badge variant={enabled ? "default" : "secondary"}>{enabled ? "Aktif" : "Nonaktif"}</Badge>
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
