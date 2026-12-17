"use client";

import type { TemplateSummary } from "@come/shared";
import { Alert } from "@/shared/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { LoadError } from "@/shared/ui/load-error";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { useTemplates } from "../queries/useTemplates";
import { TemplateRow } from "./TemplateRow";

interface CategoryGroup {
  code: string;
  label: string;
  templates: TemplateSummary[];
}

/** Groups the list by category, keeping the order of the API (category, then template). */
function groupByCategory(templates: TemplateSummary[]): CategoryGroup[] {
  const groups = new Map<string, CategoryGroup>();
  for (const template of templates) {
    const group = groups.get(template.categoryCode) ?? {
      code: template.categoryCode,
      label: template.categoryLabel,
      templates: [],
    };
    group.templates.push(template);
    groups.set(template.categoryCode, group);
  }
  return [...groups.values()];
}

/** /admin/template: price, status, usage and demo link of every template, per category. */
export function TemplateTable() {
  const templates = useTemplates();
  // Rule §5.9: a template removed from code while invitations still use it needs attention.
  const removedInUse = templates.data?.filter((template) => !template.isAvailable && template.usedCount > 0) ?? [];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Template</h1>
        <p className="text-sm text-muted-foreground">
          Template dibuat oleh developer di kode, lalu muncul di sini dengan harga 0 dan nonaktif. Isi harganya, lalu
          aktifkan agar bisa dipilih untuk undangan baru. Undangan yang sudah memakai template tidak terpengaruh.
          Tandai maksimal 8 template sebagai <strong>unggulan</strong> untuk ditampilkan di halaman utama; template
          lainnya tetap ada di halaman Semua Template.
        </p>
      </div>

      {templates.isPending ? <p className="text-sm text-muted-foreground">Memuat…</p> : null}
      {templates.isError ? (
        <LoadError message={templates.error.message} onRetry={() => void templates.refetch()} />
      ) : null}

      {removedInUse.map((template) => (
        <Alert key={template.slug} variant="error">
          Template <strong>{template.name}</strong> sudah dihapus dari kode, tetapi masih dipakai {template.usedCount}{" "}
          undangan. Undangan tersebut tidak bisa ditampilkan sampai templatenya diganti.
        </Alert>
      ))}

      {templates.isSuccess && templates.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada template.</p>
      ) : null}

      {templates.isSuccess
        ? groupByCategory(templates.data).map((group) => (
            <Card key={group.code}>
              <CardHeader>
                <CardTitle>{group.label}</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Template</TableHead>
                      <TableHead>Harga</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Halaman utama</TableHead>
                      <TableHead className="text-right">Dipakai</TableHead>
                      <TableHead className="text-right">Demo</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {group.templates.map((template) => (
                      <TemplateRow key={template.slug} template={template} />
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))
        : null}
    </div>
  );
}
