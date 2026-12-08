"use client";

import Link from "next/link";
import { Button, buttonClassName } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { LoadError } from "@/shared/ui/load-error";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { useCategories } from "../queries/useCategories";

/** /admin/kategori: every category with its section and template counts. */
export function CategoryTable() {
  const categories = useCategories();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Kategori</h1>
        <p className="text-sm text-muted-foreground">
          Jenis acara beserta section-nya. Kategori dan section dibuat oleh developer di kode.
        </p>
      </div>

      {categories.isPending ? <p className="text-sm text-muted-foreground">Memuat…</p> : null}
      {categories.isError ? (
        <LoadError message={categories.error.message} onRetry={() => void categories.refetch()} />
      ) : null}

      {categories.isSuccess ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead className="text-right">Section</TableHead>
                  <TableHead className="text-right">Template</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.data.map((category) => (
                  <TableRow key={category.code}>
                    <TableCell>
                      <Link href={`/admin/kategori/${category.code}`} className="font-medium hover:underline">
                        {category.label}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{category.sectionCount}</TableCell>
                    <TableCell className="text-right tabular-nums">{category.templateCount}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        {category.demoInvitationId ? (
                          <Link
                            href={`/admin/kategori/${category.code}/demo`}
                            className={buttonClassName({ variant: "outline" })}
                          >
                            Edit Demo
                          </Link>
                        ) : (
                          // Demos are created when the API starts; missing only if that failed.
                          <Button variant="outline" disabled title="Undangan demo belum dibuat. Restart API.">
                            Edit Demo
                          </Button>
                        )}
                        <Link
                          href={`/admin/kategori/${category.code}#pesan-wa`}
                          className={buttonClassName({ variant: "outline" })}
                        >
                          Pesan WA Default
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
