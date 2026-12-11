"use client";

import { getCategory, toWibDate, type PublishResult } from "@come/shared";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { useState } from "react";
import { formatDay } from "@/shared/lib/format";
import { isApiError, type ApiError } from "@/shared/lib/http";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { CopyButton } from "@/shared/ui/copy-button";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import { usePortalPublish } from "../queries/usePortal";
import { usePortalContent } from "../queries/usePortalContent";

/** Fields of Pengaturan a failed publish can point at. */
const SETTINGS_PATHS: Record<string, string> = { slug: "Slug", rsvpDeadline: "Batas RSVP" };

interface PublishDialogProps {
  token: string;
  open: boolean;
  onClose: () => void;
  /** Unsaved edits somewhere: they must be saved first, or they would not be published. */
  unsaved: boolean;
  /** Content is incomplete: open Konten with the sections marked (fullCheckRequest). */
  onShowContentErrors: () => void;
  onOpenSettings: () => void;
  onOpenGuests: () => void;
}

/**
 * "Terbitkan" (docs/features/16-pemesanan-online.md rules 18–19, §8): confirm, then either
 * what is still missing, or the link of the published invitation.
 */
export function PublishDialog({
  token,
  open,
  onClose,
  unsaved,
  onShowContentErrors,
  onOpenSettings,
  onOpenGuests,
}: PublishDialogProps) {
  const publish = usePortalPublish(token);
  const [result, setResult] = useState<PublishResult | null>(null);
  const error = publish.error;

  function close() {
    onClose();
    // After the close animation would be nicer, but the dialog unmounts its content at once.
    publish.reset();
    setResult(null);
  }

  if (result) {
    return (
      <Dialog open={open} onClose={close} title="Undangan sudah terbit">
        <div className="space-y-3 text-sm">
          <p className="flex items-center gap-2 text-green-700">
            <CheckCircle2 className="size-5" />
            Undangan bisa dibuka tamu mulai sekarang.
          </p>
          <p className="rounded-md border bg-muted/40 px-3 py-2 font-medium break-all">{result.publicUrl}</p>
          <p className="text-muted-foreground">Aktif sampai {formatDay(toWibDate(result.endsAt))}.</p>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={result.publicUrl} label="Salin link" />
            <a
              href={result.publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-2 rounded-md border px-4 text-sm font-medium hover:bg-muted"
            >
              <ExternalLink className="size-4" />
              Lihat Undangan
            </a>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            Tutup
          </Button>
          <Button
            onClick={() => {
              close();
              onOpenGuests();
            }}
          >
            Kirim ke Tamu
          </Button>
        </DialogFooter>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Terbitkan undangan?"
      description="Setelah terbit, undangan bisa dibuka tamu dan slug (alamat link) tidak bisa diubah lagi."
    >
      {unsaved ? (
        <Alert variant="warning">Ada perubahan yang belum disimpan. Simpan dulu, lalu terbitkan.</Alert>
      ) : error ? (
        <PublishProblems
          token={token}
          error={error}
          onShowContentErrors={() => {
            close();
            onShowContentErrors();
          }}
          onOpenSettings={() => {
            close();
            onOpenSettings();
          }}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Pastikan isi sudah benar. Cek tampilannya lewat <span className="font-medium">Pratinjau</span> sebelum terbit.
        </p>
      )}
      <DialogFooter>
        <Button variant="outline" onClick={close}>
          Batal
        </Button>
        <Button
          disabled={unsaved || publish.isPending}
          onClick={() =>
            publish.mutate(undefined, {
              onSuccess: (data) => setResult(data),
            })
          }
        >
          {publish.isPending ? "Menerbitkan…" : error ? "Coba Lagi" : "Terbitkan"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

interface PublishProblemsProps {
  token: string;
  error: Error;
  onShowContentErrors: () => void;
  onOpenSettings: () => void;
}

/** What a 422 says is missing: content sections (marked in Konten) and Pengaturan fields. */
function PublishProblems({ token, error, onShowContentErrors, onOpenSettings }: PublishProblemsProps) {
  const content = usePortalContent(token);
  if (!isApiError(error) || error.details.length === 0) return <Alert variant="error">{error.message}</Alert>;

  const details = (error as ApiError).details;
  const category = content.data ? getCategory(content.data.categoryCode) : undefined;
  const sectionKeys = [...new Set(details.flatMap((detail) => (detail.section ? [detail.section] : [])))];
  const sectionLabels = sectionKeys.map(
    (key) => category?.sections.find((section) => section.key === key)?.label ?? key,
  );
  const others = details.filter((detail) => !detail.section);
  const settingsProblem = others.some((detail) => detail.path in SETTINGS_PATHS);

  return (
    <div className="space-y-3">
      <Alert variant="error">{error.message}</Alert>
      {sectionLabels.length > 0 ? (
        <div className="space-y-2 text-sm">
          <p>Bagian Konten yang belum lengkap: {sectionLabels.join(", ")}.</p>
          <Button variant="outline" onClick={onShowContentErrors}>
            Lengkapi Konten
          </Button>
        </div>
      ) : null}
      {others.length > 0 ? (
        <div className="space-y-2 text-sm">
          <ul className="list-disc space-y-1 pl-5">
            {others.map((detail) => (
              <li key={`${detail.path}:${detail.message}`}>
                {SETTINGS_PATHS[detail.path] ? `${SETTINGS_PATHS[detail.path]}: ` : ""}
                {detail.message}
              </li>
            ))}
          </ul>
          {settingsProblem ? (
            <Button variant="outline" onClick={onOpenSettings}>
              Buka Pengaturan
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
