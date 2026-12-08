"use client";

import type { ReactNode } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { cn } from "@/shared/lib/utils";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Select } from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import { useFieldIssue, type FieldIssue } from "./issues-context";

/**
 * Inputs of the content editor, bound to the form by name. The rules (required,
 * maximum length, formats) live in the category's schemas in @come/shared; `required`
 * and `maxLength` here only mark and limit the input to match them.
 */

interface FieldProps {
  /** Form name, e.g. "mempelai.data.pria.namaLengkap". */
  name: string;
  label: string;
  /** Marked with *: must be filled in before the invitation can be activated. */
  required?: boolean | undefined;
  hint?: ReactNode;
  className?: string | undefined;
}

/** id for a form name (dots are valid in ids, and names are unique in the form). */
export const fieldId = (name: string) => `field-${name}`;

export function FieldShell({
  name,
  label,
  required,
  hint,
  issue,
  className,
  children,
  aside,
}: FieldProps & { issue: FieldIssue | null; children: ReactNode; aside?: ReactNode }) {
  const id = fieldId(name);
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={id}>
          {label}
          {required ? (
            <span className="text-destructive" aria-label=" (wajib)">
              {" "}
              *
            </span>
          ) : null}
        </Label>
        {aside}
      </div>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {issue ? (
        <p
          id={`${id}-issue`}
          className={cn("text-sm", issue.severity === "error" ? "text-destructive" : "text-amber-700")}
        >
          {issue.message}
        </p>
      ) : null}
    </div>
  );
}

/** aria-* for an input: invalid only for errors; described by its hint and its problem. */
function ariaFor(name: string, hint: ReactNode, issue: FieldIssue | null) {
  const id = fieldId(name);
  const describedBy = [hint ? `${id}-hint` : null, issue ? `${id}-issue` : null].filter(Boolean).join(" ");
  return {
    id,
    "aria-invalid": issue?.severity === "error" ? true : undefined,
    "aria-describedby": describedBy || undefined,
  };
}

type InputType = "text" | "date" | "time" | "url";

export function TextField({
  type = "text",
  maxLength,
  placeholder,
  inputMode,
  ...props
}: FieldProps & {
  type?: InputType;
  maxLength?: number;
  placeholder?: string;
  inputMode?: "text" | "tel" | "url";
}) {
  const { register } = useFormContext();
  const issue = useFieldIssue(props.name);
  return (
    <FieldShell {...props} issue={issue}>
      <Input
        type={type}
        maxLength={maxLength}
        placeholder={placeholder}
        inputMode={inputMode}
        autoComplete="off"
        {...ariaFor(props.name, props.hint, issue)}
        {...register(props.name)}
      />
    </FieldShell>
  );
}

export function TextareaField({
  maxLength,
  rows = 3,
  placeholder,
  ...props
}: FieldProps & { maxLength: number; rows?: number; placeholder?: string }) {
  const { register, control } = useFormContext();
  const issue = useFieldIssue(props.name);
  const value: unknown = useWatch({ control, name: props.name });
  const length = typeof value === "string" ? value.length : 0;
  return (
    <FieldShell
      {...props}
      issue={issue}
      aside={
        <span className="text-xs text-muted-foreground tabular-nums" aria-hidden="true">
          {length}/{maxLength}
        </span>
      }
    >
      <Textarea
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        className="min-h-0"
        {...ariaFor(props.name, props.hint, issue)}
        {...register(props.name)}
      />
    </FieldShell>
  );
}

export function SelectField({
  options,
  ...props
}: FieldProps & { options: readonly { value: string; label: string }[] }) {
  const { register } = useFormContext();
  const issue = useFieldIssue(props.name);
  return (
    <FieldShell {...props} issue={issue}>
      <Select {...ariaFor(props.name, props.hint, issue)} {...register(props.name)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </FieldShell>
  );
}

/** Lays out fields side by side from the sm breakpoint. */
export function FieldRow({ children, columns = 2 }: { children: ReactNode; columns?: 2 | 3 }) {
  return <div className={cn("grid gap-4", columns === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>{children}</div>;
}

/** A titled group of fields inside a section, e.g. "Mempelai pria". */
export function FieldGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-4 rounded-md border p-4">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}
