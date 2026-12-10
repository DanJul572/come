"use client";

import { GUEST_IMPORT_REPORT_MAX_ROWS, type GuestImportResult } from "@come/shared";
import { Download } from "lucide-react";
import { formatThousands } from "@/shared/lib/format";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { FAILED_ROWS_FILENAME, downloadTextFile, failedRowsCsv } from "../lib/csv-download";

/** Result of an import (docs/features/08-tamu.md §4.2, rule 18). */
export function ImportReport({ result }: { result: GuestImportResult }) {
  const failedCount = result.failed.length;
  const shown = result.failed.slice(0, GUEST_IMPORT_REPORT_MAX_ROWS);

  return (
    <div className="space-y-3">
      <Alert variant={failedCount === 0 ? "success" : "warning"}>
        <strong>{formatThousands(result.imported)} berhasil</strong>
        {failedCount > 0 ? `, ${formatThousands(failedCount)} gagal` : ""}.
        {failedCount > 0 ? " Baris yang gagal tidak disimpan; perbaiki lalu import ulang." : ""}
      </Alert>

      {failedCount > 0 ? (
        <>
          <div className="max-h-72 overflow-y-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Baris</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead>Nomor</TableHead>
                  <TableHead>Alasan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((row) => (
                  <TableRow key={row.row}>
                    <TableCell className="tabular-nums">{row.row}</TableCell>
                    <TableCell className="max-w-40 truncate" title={row.name}>
                      {row.name || "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{row.phone || "—"}</TableCell>
                    <TableCell className="min-w-48 text-destructive">{row.reason}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {failedCount > shown.length ? (
            <p className="text-sm text-muted-foreground">
              Menampilkan {shown.length} dari {formatThousands(failedCount)} baris gagal. Semua baris ada di file unduhan.
            </p>
          ) : null}
          <Button variant="outline" onClick={() => downloadTextFile(FAILED_ROWS_FILENAME, failedRowsCsv(result.failed))}>
            <Download />
            Unduh baris gagal (CSV)
          </Button>
        </>
      ) : null}
    </div>
  );
}
