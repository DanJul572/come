"use client";

import { GALLERY_MAX_PHOTOS, type Image } from "@come/shared";
import type { ReactNode } from "react";
import { useController, useFormContext } from "react-hook-form";
import { ImageField, ImageListField } from "@/features/media";
import { FieldShell, fieldId } from "./fields";
import { useFieldIssue, useIssueLookup } from "./issues-context";

/**
 * Image fields of the content editor (docs/features/05-media.md §8): the media
 * feature's upload components, bound to the form by name and showing the field's
 * problem like the other fields. Uploads go to the invitation of the editor's
 * <MediaUploadScope>.
 */

interface ImageFormFieldProps {
  /** Form name, e.g. "cover.data.foto". */
  name: string;
  label: string;
  required?: boolean;
  hint?: ReactNode;
}

function describedBy(name: string, hint: ReactNode, hasIssue: boolean): string | undefined {
  const id = fieldId(name);
  return [hint ? `${id}-hint` : null, hasIssue ? `${id}-issue` : null].filter(Boolean).join(" ") || undefined;
}

export function ContentImageField({ og = false, ...props }: ImageFormFieldProps & { og?: boolean }) {
  const { control } = useFormContext();
  const { field } = useController({ control, name: props.name });
  const issue = useFieldIssue(props.name);
  return (
    <FieldShell {...props} issue={issue}>
      <ImageField
        id={fieldId(props.name)}
        label={props.label}
        og={og}
        value={(field.value as Image | null) ?? null}
        onChange={field.onChange}
        invalid={issue?.severity === "error"}
        describedBy={describedBy(props.name, props.hint, issue !== null)}
      />
    </FieldShell>
  );
}

export function ContentImageListField({ max = GALLERY_MAX_PHOTOS, ...props }: ImageFormFieldProps & { max?: number }) {
  const { control } = useFormContext();
  const { field } = useController({ control, name: props.name });
  const listIssue = useFieldIssue(props.name);
  const issueOf = useIssueLookup();
  const value = (field.value as Image[] | undefined) ?? [];

  // A photo's own problem (e.g. it no longer exists) marks that photo; the first one is
  // also shown under the field when the list itself has no problem.
  const itemIssues = value.map((_, index) => issueOf(`${props.name}.${index}`));
  const issue = listIssue ?? itemIssues.find((item) => item !== null) ?? null;

  return (
    <FieldShell {...props} issue={issue}>
      <ImageListField
        id={fieldId(props.name)}
        label={props.label}
        max={max}
        value={value}
        onChange={field.onChange}
        itemErrors={itemIssues.map((item) => (item?.severity === "error" ? item.message : null))}
        invalid={issue?.severity === "error"}
        describedBy={describedBy(props.name, props.hint, issue !== null)}
      />
    </FieldShell>
  );
}
