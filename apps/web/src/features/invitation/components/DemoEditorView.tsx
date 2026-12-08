"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { isApiError } from "@/shared/lib/http";
import { LoadError } from "@/shared/ui/load-error";
import { useUnsavedChangesGuard } from "../hooks/useUnsavedChangesGuard";
import { useDemoInvitation } from "../queries/useInvitation";
import { UnsavedChangesDialog } from "./UnsavedChangesDialog";
import { ContentEditor } from "./editor/ContentEditor";

/**
 * /admin/kategori/[code]/demo (rule 24, §8): the same content editor as the Konten tab,
 * for the category's demo invitation. No settings, guests, RSVP, payments or customer
 * access: a demo has no slug, end date or preview link.
 */
export function DemoEditorView({ categoryCode }: { categoryCode: string }) {
  const demo = useDemoInvitation(categoryCode);
  const [dirty, setDirty] = useState(false);
  const guard = useUnsavedChangesGuard(dirty);
  const { refetch } = demo;
  const reload = useCallback(async () => (await refetch()).data, [refetch]);

  if (demo.isPending) return <p className="text-sm text-muted-foreground">Memuat…</p>;
  if (isApiError(demo.error, 404)) {
    return (
      <div className="space-y-4">
        <BackLink />
        <p className="text-sm text-muted-foreground">Kategori ini tidak ditemukan atau belum punya undangan demo.</p>
      </div>
    );
  }
  if (demo.isError) return <LoadError message={demo.error.message} onRetry={() => void demo.refetch()} />;

  const data = demo.data;
  return (
    <div className="space-y-6">
      <BackLink />
      <header className="space-y-1">
        <h1 className="text-xl font-semibold">Undangan Demo — {data.categoryLabel}</h1>
        <p className="text-sm text-muted-foreground">
          Konten contoh untuk semua link demo template {data.categoryLabel}. Sampai fitur Tampilan Undangan selesai,
          link /demo/&lt;template&gt; masih memakai konten bawaan dari kode.
        </p>
      </header>
      <ContentEditor invitation={data} onDirtyChange={setDirty} onReload={reload} />
      <UnsavedChangesDialog guard={guard} />
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/admin/kategori" className="text-sm text-muted-foreground hover:text-foreground">
      ← Kembali ke daftar kategori
    </Link>
  );
}
