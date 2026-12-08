"use client";

import type { Image } from "@come/shared";
import type { ReactNode } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { FieldShell, fieldId } from "./fields";
import { useFieldIssue } from "./issues-context";

/**
 * Image fields until fitur 05 (Media) exists: upload is not possible yet, so this only
 * shows images already stored (none for now) and the field's problem, if any.
 * Fitur 05 replaces it with ImageField.
 */
export function ImageFieldPlaceholder({
  name,
  label,
  multiple = false,
  required,
  hint,
}: {
  name: string;
  label: string;
  multiple?: boolean;
  required?: boolean;
  hint?: ReactNode;
}) {
  const { control } = useFormContext();
  const value: unknown = useWatch({ control, name });
  const issue = useFieldIssue(name);
  const images = (Array.isArray(value) ? value : value ? [value] : []) as Image[];

  return (
    <FieldShell name={name} label={label} required={required} hint={hint} issue={issue}>
      <div
        id={fieldId(name)}
        className="flex min-h-20 flex-wrap items-center gap-3 rounded-md border border-dashed bg-muted/40 p-3"
      >
        {images.map((image) => (
          <img
            key={image.mediaId}
            src={image.url}
            alt=""
            className="size-16 rounded border object-cover"
          />
        ))}
        <p className="text-sm text-muted-foreground">
          {images.length > 0 ? `${images.length} gambar tersimpan. ` : multiple ? "Belum ada foto. " : "Belum ada gambar. "}
          Upload tersedia setelah fitur Media.
        </p>
      </div>
    </FieldShell>
  );
}
