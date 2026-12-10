"use client";

import { GUEST_IMPORT_EXCEL_TIP, GUEST_IMPORT_TEMPLATE_FILENAME, type GuestImportResult } from "@come/shared";
import { Download } from "lucide-react";
import { useId, useState } from "react";
import { isApiError } from "@/shared/lib/http";
import { Alert } from "@/shared/ui/alert";
import { Button, buttonClassName } from "@/shared/ui/button";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import { Label } from "@/shared/ui/label";
import { guestApi, type GuestScope } from "../api/guest.api";
import { getCsvFileError } from "../lib/csv-file";
import { useImportGuests } from "../queries/mutations";
import { ImportReport } from "./ImportReport";

interface ImportCsvDialogProps {
  scope: GuestScope;
  open: boolean;
  onClose: () => void;
}

/** "Import CSV": example file, pick a file, then the report (docs/features/08-tamu.md §4.2). */
export function ImportCsvDialog({ scope, open, onClose }: ImportCsvDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} title="Import Tamu dari CSV" className="max-w-2xl">
      <ImportCsvForm scope={scope} onDone={onClose} />
    </Dialog>
  );
}

function ImportCsvForm({ scope, onDone }: { scope: GuestScope; onDone: () => void }) {
  const importGuests = useImportGuests(scope);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [result, setResult] = useState<GuestImportResult | null>(null);
  const inputId = useId();

  if (result) {
    return (
      <div className="space-y-4">
        <ImportReport result={result} />
        <DialogFooter>
          <Button variant="outline" onClick={() => setResult(null)}>
            Import file lain
          </Button>
          <Button onClick={onDone}>Selesai</Button>
        </DialogFooter>
      </div>
    );
  }

  const apiError = importGuests.error;
  // 422 on "file" = the whole file was refused (no header, no data, too many rows).
  const message = fileError ?? (apiError ? (isApiError(apiError) ? apiError.message : "Import gagal. Silakan coba lagi.") : null);

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!file) {
          setFileError("Pilih file CSV");
          return;
        }
        importGuests.mutate(file, { onSuccess: setResult });
      }}
    >
      <div className="space-y-2 text-sm text-muted-foreground">
        <p>
          Baris pertama berisi judul kolom <code className="text-foreground">nama</code> dan{" "}
          <code className="text-foreground">nomor_hp</code>. Pemisah koma atau titik koma, maksimal 1.000 baris dan 1
          MB. Tamu yang sudah ada tidak ditimpa.
        </p>
        <a
          href={guestApi.templateUrl(scope)}
          download={GUEST_IMPORT_TEMPLATE_FILENAME}
          className={buttonClassName({ variant: "outline" })}
        >
          <Download />
          Unduh contoh CSV
        </a>
        <p>{GUEST_IMPORT_EXCEL_TIP}</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor={inputId}>File CSV</Label>
        <input
          id={inputId}
          type="file"
          accept=".csv,text/csv"
          aria-invalid={!!message}
          className="block w-full text-sm file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-muted"
          onChange={(event) => {
            const picked = event.target.files?.[0] ?? null;
            importGuests.reset();
            setFile(picked);
            setFileError(picked ? getCsvFileError(picked) : null);
          }}
        />
      </div>

      {message ? <Alert variant="error">{message}</Alert> : null}

      <DialogFooter>
        <Button variant="outline" onClick={onDone} disabled={importGuests.isPending}>
          Batal
        </Button>
        <Button type="submit" disabled={importGuests.isPending || !!fileError}>
          {importGuests.isPending ? "Mengimport…" : "Import"}
        </Button>
      </DialogFooter>
    </form>
  );
}
