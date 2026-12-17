"use client";

import { ACTIVATE_WITHOUT_PRICE_MESSAGE, type TemplateSummary, type UpdateTemplateInput } from "@come/shared";
import { useState } from "react";
import { ApiError } from "@/shared/lib/http";
import { Badge } from "@/shared/ui/badge";
import { buttonClassName } from "@/shared/ui/button";
import { Switch } from "@/shared/ui/switch";
import { TableCell, TableRow } from "@/shared/ui/table";
import { useUpdateTemplate } from "../queries/useUpdateTemplate";
import { DemoLinkButton } from "./DemoLinkButton";
import { PriceInput } from "./PriceInput";

interface RowErrors {
  price: string | null;
  active: string | null;
  featured: string | null;
}

/**
 * Splits a failed update into the message under the price, the active switch and the featured
 * switch. A failed featured change (fitur 18) always shows under its own switch.
 */
function splitError(error: Error | null, input: UpdateTemplateInput | undefined): RowErrors {
  const none: RowErrors = { price: null, active: null, featured: null };
  if (!error) return none;
  const isFeaturedChange = input?.isFeatured !== undefined;
  if (!(error instanceof ApiError)) {
    const message = "Gagal menyimpan. Silakan coba lagi.";
    return isFeaturedChange ? { ...none, featured: message } : { ...none, active: message };
  }
  const detail = (path: string) => error.details.find((item) => item.path === path)?.message ?? null;
  if (isFeaturedChange) return { ...none, featured: detail("isFeatured") ?? error.message };
  const price = detail("price");
  if (price) return { ...none, price };
  return { ...none, active: detail("isActive") ?? error.message };
}

/** One template: thumbnail, name, styles, inline price, active and featured switches, usage and demo links. */
export function TemplateRow({ template }: { template: TemplateSummary }) {
  const update = useUpdateTemplate(template.slug);
  // Shown without calling the API when the rule is already known to fail (price 0).
  const [localError, setLocalError] = useState<string | null>(null);
  const errors = splitError(update.error, update.variables);
  const activeError = localError ?? errors.active;

  function toggle(isActive: boolean) {
    setLocalError(null);
    if (isActive && template.price === 0) {
      setLocalError(ACTIVATE_WITHOUT_PRICE_MESSAGE);
      return;
    }
    update.mutate({ isActive });
  }

  return (
    <TableRow className={template.isAvailable ? undefined : "bg-muted/40"}>
      <TableCell>
        <div className="flex items-center gap-3">
          {template.thumbnailUrl ? (
            <img
              src={template.thumbnailUrl}
              alt=""
              width={45}
              height={60}
              loading="lazy"
              className="h-15 w-11.25 shrink-0 rounded border object-cover"
            />
          ) : (
            <div className="h-15 w-11.25 shrink-0 rounded border border-dashed" />
          )}
          <div className="space-y-1">
            <p className="font-medium">{template.name}</p>
            <p className="font-mono text-xs text-muted-foreground">{template.slug}</p>
            {template.styles.length > 0 ? (
              <ul className="flex flex-wrap gap-1" aria-label={`Gaya ${template.name}`}>
                {template.styles.map((style) => (
                  <li key={style.code}>
                    <Badge variant="outline">{style.label}</Badge>
                  </li>
                ))}
              </ul>
            ) : null}
            {template.isAvailable ? null : <Badge variant="secondary">Dihapus dari kode</Badge>}
          </div>
        </div>
      </TableCell>
      <TableCell>
        <PriceInput
          key={template.price}
          id={`price-${template.slug}`}
          label={`Harga ${template.name}`}
          price={template.price}
          disabled={update.isPending}
          serverError={errors.price}
          onSave={(price) => {
            setLocalError(null);
            update.mutate({ price });
          }}
        />
      </TableCell>
      <TableCell>
        <div className="flex w-44 flex-col gap-1">
          <div className="flex items-center gap-2">
            <Switch
              checked={template.isActive}
              onCheckedChange={toggle}
              disabled={update.isPending || !template.isAvailable}
              aria-label={`Aktifkan ${template.name}`}
              aria-describedby={activeError ? `active-${template.slug}-error` : undefined}
            />
            <span className="text-sm text-muted-foreground">{template.isActive ? "Aktif" : "Nonaktif"}</span>
          </div>
          {activeError ? (
            <p id={`active-${template.slug}-error`} className="text-xs text-destructive">
              {activeError}
            </p>
          ) : null}
          {/* Fitur 18 rules 6–8: shown on the landing page while active; at most 8. Same cell as
              the active switch, so the table keeps its width next to the admin sidebar. */}
          <div className="mt-2 flex items-center gap-2">
            <Switch
              checked={template.isFeatured}
              onCheckedChange={(isFeatured) => {
                setLocalError(null);
                update.mutate({ isFeatured });
              }}
              disabled={update.isPending || !template.isAvailable}
              aria-label={`Jadikan ${template.name} unggulan`}
              aria-describedby={errors.featured ? `featured-${template.slug}-error` : undefined}
            />
            <span className="text-sm text-muted-foreground">
              {template.isFeatured ? "Unggulan" : "Bukan unggulan"}
            </span>
          </div>
          {errors.featured ? (
            <p id={`featured-${template.slug}-error`} className="text-xs text-destructive">
              {errors.featured}
            </p>
          ) : null}
        </div>
      </TableCell>
      <TableCell className="text-right tabular-nums">{template.usedCount}</TableCell>
      <TableCell>
        <div className="flex items-start justify-end gap-2">
          <DemoLinkButton demoUrl={template.demoUrl} />
          {template.isAvailable ? (
            <a
              href={template.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClassName({ variant: "outline" })}
            >
              Buka Demo
            </a>
          ) : null}
        </div>
      </TableCell>
    </TableRow>
  );
}
