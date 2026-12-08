"use client";

import Link from "next/link";
import { isApiError } from "@/shared/lib/http";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { LoadError } from "@/shared/ui/load-error";
import { useCategory } from "../queries/useCategory";
import { SectionList } from "./SectionList";
import { WaMessageForm } from "./WaMessageForm";

/** /admin/kategori/[code]: read-only section list and the default WhatsApp message form. */
export function CategoryDetailView({ code }: { code: string }) {
  const category = useCategory(code);

  return (
    <div className="space-y-6">
      <Link href="/admin/kategori" className="text-sm text-muted-foreground hover:text-foreground">
        ← Kembali ke daftar kategori
      </Link>

      {category.isPending ? <p className="text-sm text-muted-foreground">Memuat…</p> : null}
      {isApiError(category.error, 404) ? (
        <p className="text-sm text-muted-foreground">Kategori tidak ditemukan.</p>
      ) : category.isError ? (
        <LoadError message={category.error.message} onRetry={() => void category.refetch()} />
      ) : null}

      {category.isSuccess ? (
        <>
          <div className="space-y-1">
            <h1 className="text-xl font-semibold">{category.data.label}</h1>
            <p className="text-sm text-muted-foreground">
              {category.data.sectionCount} section · {category.data.templateCount} template
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Section</CardTitle>
              <CardDescription>
                Urutan form konten undangan. Urutan tampil di undangan ditentukan oleh template.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SectionList sections={category.data.sections} />
            </CardContent>
          </Card>

          <Card id="pesan-wa" className="scroll-mt-6">
            <CardHeader>
              <CardTitle>Pesan WA Default</CardTitle>
              <CardDescription>
                Dipakai oleh undangan yang belum punya pesan sendiri, dan langsung berlaku setelah disimpan.
                Undangan yang pesannya sudah diubah tidak terpengaruh.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <WaMessageForm
                code={category.data.code}
                defaultWaMessage={category.data.defaultWaMessage}
                lastEdit={category.data.defaultWaMessageEdit}
              />
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
