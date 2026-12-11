"use client";

import type { AnySectionDefinition } from "@come/shared";
import type { ReactNode } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Card } from "@/shared/ui/card";
import { Switch } from "@/shared/ui/switch";
import { useSectionIssues } from "./issues-context";

/**
 * One section of the content editor (§8 tab Konten): a header that opens and closes
 * the form, the on/off switch, and a red (error) or amber (warning) mark with the
 * number of problems.
 */
export function SectionPanel({
  section,
  open,
  onOpenChange,
  readOnly = false,
  children,
}: {
  section: AnySectionDefinition;
  /** The on/off switch is shown but cannot be changed (fitur 15: an ended invitation). */
  readOnly?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const { control } = useFormContext();
  const enabledName = `${section.key}.enabled`;
  const enabled = useWatch({ control, name: enabledName }) === true;
  const { errorCount, warningCount, errorMessages, warningMessages } = useSectionIssues(section.key);
  const bodyId = `section-body-${section.key}`;
  const titleId = `section-title-${section.key}`;
  const descriptionId = `section-description-${section.key}`;

  return (
    <Card
      id={`section-${section.key}`}
      className={cn(
        "scroll-mt-4 overflow-hidden",
        errorCount > 0 ? "border-destructive" : warningCount > 0 ? "border-amber-500" : undefined,
      )}
    >
      <div className="flex items-start gap-3 p-4">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          aria-labelledby={titleId}
          aria-describedby={section.description ? descriptionId : undefined}
          onClick={() => onOpenChange(!open)}
          className="flex min-w-0 flex-1 items-start gap-3 rounded text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            aria-hidden="true"
            className={cn("mt-0.5 text-muted-foreground transition-transform", open ? "rotate-90" : undefined)}
          >
            ▸
          </span>
          <span className="min-w-0 space-y-0.5">
            <span id={titleId} className={cn("block font-medium", !enabled && "text-muted-foreground")}>
              {section.label}
            </span>
            {section.description ? (
              <span id={descriptionId} className="block text-sm text-muted-foreground">
                {section.description}
              </span>
            ) : null}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          {errorCount > 0 ? (
            <Badge className="border-transparent bg-destructive text-white">{errorCount} perlu diperbaiki</Badge>
          ) : warningCount > 0 ? (
            <Badge className="border-transparent bg-amber-100 text-amber-900">Belum lengkap</Badge>
          ) : null}
          {section.required ? <Badge variant="outline">Wajib</Badge> : null}
          <Controller
            control={control}
            name={enabledName}
            render={({ field }) => (
              <Switch
                checked={field.value === true}
                onCheckedChange={field.onChange}
                onBlur={field.onBlur}
                disabled={section.required || readOnly}
                aria-label={`Tampilkan section ${section.label} di undangan`}
                title={section.required ? "Section wajib selalu tampil" : undefined}
              />
            )}
          />
        </div>
      </div>

      {open ? (
        <div id={bodyId} className="space-y-4 border-t p-4">
          {enabled ? null : (
            <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
              Section ini disembunyikan dari undangan. Isinya tetap tersimpan dan muncul lagi jika diaktifkan.
            </p>
          )}
          {errorMessages.map((message) => (
            <p key={message} className="text-sm text-destructive">
              {message}
            </p>
          ))}
          {warningMessages.map((message) => (
            <p key={message} className="text-sm text-amber-700">
              {message}
            </p>
          ))}
          {children}
        </div>
      ) : null}
    </Card>
  );
}
