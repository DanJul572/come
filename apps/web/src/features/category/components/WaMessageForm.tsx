"use client";

import {
  WA_MESSAGE_MAX_LENGTH,
  WA_MESSAGE_VARIABLES,
  updateCategoryWaMessageSchema,
  type CategoryDetail,
} from "@come/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { applyApiError } from "@/shared/lib/form-errors";
import { formatDateTime } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { insertAtSelection } from "@/shared/lib/insert-text";
import { useUpdateCategoryWaMessage } from "../queries/useUpdateCategoryWaMessage";

const FIELD = "defaultWaMessage";

interface WaMessageFormProps {
  code: string;
  defaultWaMessage: string;
  lastEdit: CategoryDetail["defaultWaMessageEdit"];
}

/**
 * Edits the category's default WhatsApp message. Clicking a variable inserts it at
 * the cursor. The same rules as the API (shared schema) run before sending.
 */
export function WaMessageForm({ code, defaultWaMessage, lastEdit }: WaMessageFormProps) {
  const update = useUpdateCategoryWaMessage(code);
  const [saved, setSaved] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    reset,
    control,
    formState: { errors, isSubmitting, isDirty, isSubmitted },
  } = useForm({ resolver: zodResolver(updateCategoryWaMessageSchema), defaultValues: { [FIELD]: defaultWaMessage } });
  const message = useWatch({ control, name: FIELD });
  const { ref: registerRef, ...textareaProps } = register(FIELD, { onChange: () => setSaved(false) });

  const onSubmit = handleSubmit(async (input) => {
    setSaved(false);
    try {
      const detail = await update.mutateAsync(input);
      reset({ [FIELD]: detail.defaultWaMessage }); // the saved (trimmed) text becomes the new baseline
      setSaved(true);
    } catch (error) {
      applyApiError(error, setError, [FIELD]);
    }
  });

  const insertVariable = (token: string) => {
    const textarea = textareaRef.current;
    const next = insertAtSelection(
      message,
      textarea?.selectionStart ?? message.length,
      textarea?.selectionEnd ?? message.length,
      token,
    );
    // Validate right away only after the first submit, like typing does.
    setValue(FIELD, next.value, { shouldDirty: true, shouldValidate: isSubmitted });
    setSaved(false);
    // Put the cursor after the inserted variable once React has updated the textarea.
    requestAnimationFrame(() => {
      textarea?.focus();
      textarea?.setSelectionRange(next.cursor, next.cursor);
    });
  };

  const tooLong = message.length > WA_MESSAGE_MAX_LENGTH;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {saved ? <Alert variant="success">Pesan WA default berhasil disimpan.</Alert> : null}
      {errors.root?.server ? <Alert variant="error">{errors.root.server.message}</Alert> : null}

      <div className="space-y-2">
        <Label htmlFor={FIELD}>Pesan</Label>
        <Textarea
          id={FIELD}
          rows={14}
          aria-invalid={!!errors[FIELD]}
          aria-describedby={`${FIELD}-error ${FIELD}-count`}
          ref={(element) => {
            registerRef(element);
            textareaRef.current = element;
          }}
          {...textareaProps}
        />
        <div className="flex items-start justify-between gap-4 text-sm">
          <p id={`${FIELD}-error`} className="text-destructive">
            {errors[FIELD]?.message}
          </p>
          <p
            id={`${FIELD}-count`}
            className={cn("shrink-0 tabular-nums", tooLong ? "text-destructive" : "text-muted-foreground")}
          >
            {message.length} / {WA_MESSAGE_MAX_LENGTH}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Variabel</p>
        <p className="text-sm text-muted-foreground">Klik untuk menyisipkan di posisi kursor.</p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {WA_MESSAGE_VARIABLES.map((variable) => (
            <li key={variable.token} className="flex items-center gap-2 text-sm">
              <Button variant="outline" className="h-7 px-2 font-mono text-xs" onClick={() => insertVariable(variable.token)}>
                {variable.token}
              </Button>
              <span className="text-muted-foreground">{variable.description}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={isSubmitting || !isDirty}>
          {isSubmitting ? "Menyimpan…" : "Simpan Pesan"}
        </Button>
        {isDirty ? (
          <Button variant="ghost" onClick={() => reset()} disabled={isSubmitting}>
            Batalkan perubahan
          </Button>
        ) : null}
        {lastEdit ? (
          <p className="text-sm text-muted-foreground">
            Terakhir diubah oleh {lastEdit.byName}, {formatDateTime(lastEdit.at)}
          </p>
        ) : null}
      </div>
    </form>
  );
}
