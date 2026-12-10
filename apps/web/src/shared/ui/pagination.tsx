"use client";

import { useId } from "react";
import { PAGE_SIZE_OPTIONS } from "@/shared/hooks/usePageSize";
import { formatThousands } from "@/shared/lib/format";
import { pageCountOf, pageItems, pageRange } from "@/shared/lib/pagination";
import { cn } from "@/shared/lib/utils";
import { buttonClassName } from "./button";

interface PaginationProps {
  page: number;
  pageSize: number;
  /** Rows matching the filter (all pages). */
  total: number;
  /** What the rows are, for "Menampilkan 1–20 dari 120 undangan". */
  noun: string;
  onPageChange: (page: number) => void;
  /** Shows the "Baris" picker (10 / 20 / 50 / 100). */
  onPageSizeChange?: (size: number) => void;
  className?: string;
}

/**
 * The pager under a table: "Menampilkan 51–100 dari 1.000 tamu", rows per page, and
 * ‹ Sebelumnya 1 … 4 [5] 6 … 20 Berikutnya ›. Below 640 px the numbers fold into
 * ‹ 5 / 20 › so nothing scrolls sideways. The page buttons only show with more than one page.
 */
export function Pagination({ page, pageSize, total, noun, onPageChange, onPageSizeChange, className }: PaginationProps) {
  const sizeId = useId();
  if (total <= 0) return null;
  const pageCount = pageCountOf(total, pageSize);
  const { from, to } = pageRange(page, pageSize, total);

  return (
    <nav aria-label="Halaman" className={cn("flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between", className)}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-muted-foreground">
        <p aria-live="polite" className="tabular-nums">
          Menampilkan {formatThousands(from)}–{formatThousands(to)} dari {formatThousands(total)} {noun}
        </p>
        {onPageSizeChange ? (
          <div className="flex items-center gap-2">
            <label htmlFor={sizeId}>Baris</label>
            <select
              id={sizeId}
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
              className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {pageCount > 1 ? (
        <div className="flex items-center justify-between gap-1 sm:justify-end">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Halaman sebelumnya"
            className={buttonClassName({ variant: "outline", className: "max-sm:size-11 max-sm:px-0 sm:px-3" })}
          >
            <span aria-hidden="true">‹</span>
            <span className="max-sm:hidden">Sebelumnya</span>
          </button>

          <p className="px-3 tabular-nums sm:hidden">
            Halaman <strong>{page}</strong> / {pageCount}
          </p>
          <ol className="flex items-center gap-1 max-sm:hidden">
            {pageItems(page, pageCount).map((item, index) =>
              item === "gap" ? (
                <li key={`gap-${index}`} aria-hidden="true" className="w-6 text-center text-muted-foreground">
                  …
                </li>
              ) : (
                <li key={item}>
                  <button
                    type="button"
                    onClick={() => onPageChange(item)}
                    aria-label={`Halaman ${item}`}
                    aria-current={item === page ? "page" : undefined}
                    className={buttonClassName({
                      variant: item === page ? "default" : "ghost",
                      className: "min-w-9 px-2 tabular-nums",
                    })}
                  >
                    {item}
                  </button>
                </li>
              ),
            )}
          </ol>

          <button
            type="button"
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
            aria-label="Halaman berikutnya"
            className={buttonClassName({ variant: "outline", className: "max-sm:size-11 max-sm:px-0 sm:px-3" })}
          >
            <span className="max-sm:hidden">Berikutnya</span>
            <span aria-hidden="true">›</span>
          </button>
        </div>
      ) : null}
    </nav>
  );
}
