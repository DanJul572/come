"use client";

import {
  WA_MESSAGE_MAX_LENGTH,
  WA_MESSAGE_VARIABLES,
  WA_PREVIEW_SAMPLE_GUEST,
  renderMessage,
  updateWaMessageSchema,
  type WaMessageDetail,
} from "@come/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { applyApiError } from "@/shared/lib/form-errors";
import { insertAtSelection } from "@/shared/lib/insert-text";
import { cn } from "@/shared/lib/utils";
import { Alert } from "@/shared/ui/alert";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import { Textarea } from "@/shared/ui/textarea";
import type { WhatsappScope } from "../api/whatsapp.api";
import { useResetWaMessage, useSaveWaMessage, useWaMessage } from "../queries/useWaMessage";
import { WaPreviewBubble } from "./WaPreviewBubble";

const FIELD = "message";

export interface WaPreviewGuest {
  name: string;
  link: string;
}

interface WaMessageEditorProps {
  scope: WhatsappScope;
  /** The newest guest; null = no guests yet (a sample is shown); undefined = still loading. */
  previewGuest: WaPreviewGuest | null | undefined;
  /** https://domain.com/<slug>, for the sample guest's link. */
  publicUrl: string | null;
  /** The customer portal of an ended invitation: view only (rule 8). */
  readOnly?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
}

/** The Pesan WA tab (docs/features/10-whatsapp.md §8): loads the message, then shows the form. */
export function WaMessageEditor(props: WaMessageEditorProps) {
  const message = useWaMessage(props.scope);
  if (message.isPending) return <p className="text-sm text-muted-foreground">Memuat…</p>;
  if (message.isError) return <LoadError message={message.error.message} onRetry={() => void message.refetch()} />;
  return <WaMessageForm {...props} detail={message.data} />;
}

type Notice = "saved" | "reset" | null;

function WaMessageForm({
  scope,
  previewGuest,
  publicUrl,
  readOnly = false,
  onDirtyChange,
  detail,
}: WaMessageEditorProps & { detail: WaMessageDetail }) {
  const save = useSaveWaMessage(scope);
  const reset = useResetWaMessage(scope);
  const [notice, setNotice] = useState<Notice>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    reset: resetForm,
    control,
    formState: { errors, isSubmitting, isDirty, isSubmitted },
  } = useForm({ resolver: zodResolver(updateWaMessageSchema), defaultValues: { [FIELD]: detail.message } });
  const text = useWatch({ control, name: FIELD });
  const { ref: registerRef, ...textareaProps } = register(FIELD, { onChange: () => setNotice(null) });

  useEffect(() => onDirtyChange?.(isDirty), [isDirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  // The message can change elsewhere (the other scope, the category default): follow it
  // while nothing is being edited here.
  useEffect(() => {
    if (!isDirty) resetForm({ [FIELD]: detail.message });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the stored message changes
  }, [detail.message]);

  const onSubmit = handleSubmit(async (input) => {
    setNotice(null);
    try {
      const saved = await save.mutateAsync(input);
      resetForm({ [FIELD]: saved.message }); // the saved (trimmed) text becomes the new baseline
      setNotice("saved");
    } catch (error) {
      applyApiError(error, setError, [FIELD]);
    }
  });

  async function resetToDefault() {
    setConfirmReset(false);
    setNotice(null);
    try {
      const saved = await reset.mutateAsync();
      resetForm({ [FIELD]: saved.message });
      setNotice("reset");
    } catch (error) {
      applyApiError(error, setError, [FIELD]);
    }
  }

  const insertVariable = (token: string) => {
    const textarea = textareaRef.current;
    const next = insertAtSelection(
      text,
      textarea?.selectionStart ?? text.length,
      textarea?.selectionEnd ?? text.length,
      token,
    );
    // Validate right away only after the first submit, like typing does.
    setValue(FIELD, next.value, { shouldDirty: true, shouldValidate: isSubmitted });
    setNotice(null);
    requestAnimationFrame(() => {
      textarea?.focus();
      textarea?.setSelectionRange(next.cursor, next.cursor);
    });
  };

  const sample = !previewGuest;
  const guest = previewGuest ?? {
    name: WA_PREVIEW_SAMPLE_GUEST.name,
    link: `${publicUrl ?? ""}?g=${WA_PREVIEW_SAMPLE_GUEST.code}`,
  };
  const preview = renderMessage(text, { guestName: guest.name, link: guest.link, ...detail.context });
  const missingContext = !detail.context.title || !detail.context.eventDate;
  const tooLong = text.length > WA_MESSAGE_MAX_LENGTH;
  // "Kembalikan ke Default" asks first only when something different would be lost.
  const differsFromDefault = text.trim() !== detail.defaultMessage;
  const busy = isSubmitting || reset.isPending;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>Pesan WhatsApp</CardTitle>
            <Badge variant="outline">{detail.isDefault ? "Mengikuti pesan default kategori" : "Pesan khusus undangan ini"}</Badge>
          </div>
          <CardDescription>
            Pesan ini dikirim ke setiap tamu lewat tombol Kirim di tab Tamu. Variabel diganti dengan data tamu dan acara.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            {notice === "saved" ? <Alert variant="success">Pesan WA berhasil disimpan.</Alert> : null}
            {notice === "reset" ? <Alert variant="success">Pesan WA kembali mengikuti pesan default kategori.</Alert> : null}
            {errors.root?.server ? <Alert variant="error">{errors.root.server.message}</Alert> : null}

            <div className="space-y-2">
              <Label htmlFor="wa-message">Pesan</Label>
              <Textarea
                id="wa-message"
                rows={16}
                readOnly={readOnly}
                aria-invalid={!!errors[FIELD]}
                aria-describedby="wa-message-error wa-message-count"
                ref={(element) => {
                  registerRef(element);
                  textareaRef.current = element;
                }}
                {...textareaProps}
              />
              <div className="flex items-start justify-between gap-4 text-sm">
                <p id="wa-message-error" className="text-destructive">
                  {errors[FIELD]?.message}
                </p>
                <p
                  id="wa-message-count"
                  className={cn("shrink-0 tabular-nums", tooLong ? "text-destructive" : "text-muted-foreground")}
                >
                  {text.length} / {WA_MESSAGE_MAX_LENGTH}
                </p>
              </div>
            </div>

            {readOnly ? null : (
              <div className="space-y-2">
                <p className="text-sm font-medium">Variabel</p>
                <p className="text-sm text-muted-foreground">Ketuk untuk menyisipkan di posisi kursor.</p>
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {WA_MESSAGE_VARIABLES.map((variable) => (
                    <li key={variable.token} className="flex items-center gap-2 text-sm">
                      <Button
                        variant="outline"
                        className="h-9 px-2.5 font-mono text-xs sm:h-7 sm:px-2"
                        onClick={() => insertVariable(variable.token)}
                      >
                        {variable.token}
                      </Button>
                      <span className="text-muted-foreground">{variable.description}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {readOnly ? null : (
              <div
                className={cn(
                  "flex flex-wrap items-center gap-2",
                  // Phones: with unsaved changes the buttons stay at the bottom of the screen,
                  // above the portal's tab bar (--portal-bottom), while the long message scrolls.
                  isDirty &&
                    "max-md:sticky max-md:bottom-[var(--portal-bottom,0px)] max-md:z-10 max-md:-mx-6 max-md:border-t max-md:bg-background max-md:px-6 max-md:py-3 max-md:[&>button]:h-11",
                )}
              >
                <Button type="submit" disabled={busy || !isDirty} className={cn(isDirty && "max-md:flex-1")}>
                  {isSubmitting ? "Menyimpan…" : "Simpan Pesan"}
                </Button>
                {isDirty ? (
                  <Button variant="ghost" onClick={() => resetForm()} disabled={busy}>
                    Batalkan perubahan
                  </Button>
                ) : null}
                <Button
                  variant="outline"
                  // Phones: the sticky bar keeps one row (Simpan, Batalkan) while editing.
                  className={cn("ml-auto", isDirty && "max-md:hidden")}
                  disabled={busy || (detail.isDefault && !isDirty)}
                  onClick={() => (differsFromDefault ? setConfirmReset(true) : void resetToDefault())}
                >
                  {reset.isPending ? "Mengembalikan…" : "Kembalikan ke Default"}
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      <Card className="self-start">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>Pratinjau</CardTitle>
            {sample ? <Badge variant="outline">Contoh</Badge> : null}
          </div>
          <CardDescription>
            {sample
              ? `Belum ada tamu, jadi dipakai contoh tamu “${guest.name}”.`
              : `Untuk tamu terbaru: ${guest.name}. Pesan yang terbuka di WhatsApp sama persis dengan ini.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {missingContext ? (
            <p className="rounded-md border border-amber-500/40 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Judul/tanggal acara belum diisi di tab Konten.
            </p>
          ) : null}
          <WaPreviewBubble text={preview} />
        </CardContent>
      </Card>

      <Dialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Kembalikan ke pesan default?"
        description="Pesan di editor diganti dengan pesan default kategori, dan selanjutnya ikut berubah jika pesan default diubah admin."
      >
        <DialogFooter>
          <Button variant="outline" onClick={() => setConfirmReset(false)}>
            Batal
          </Button>
          <Button onClick={() => void resetToDefault()}>Kembalikan ke Default</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
