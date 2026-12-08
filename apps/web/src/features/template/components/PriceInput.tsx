"use client";

import { templatePriceField } from "@come/shared";
import { useState, type KeyboardEvent } from "react";
import { formatThousands } from "@/shared/lib/format";
import { Input } from "@/shared/ui/input";
import { formatPriceInput, parsePriceInput } from "../lib/price";

interface PriceInputProps {
  id: string;
  label: string;
  price: number;
  disabled: boolean;
  /** Error from the server for the price, shown under the field. */
  serverError: string | null;
  onSave: (price: number) => void;
}

/**
 * Inline price editor: type, then Enter or leave the field to save; Escape cancels.
 * Nothing is sent when the value did not change. The parent resets it with `key`
 * after a successful save, so the field always starts from the saved price.
 */
export function PriceInput({ id, label, price, disabled, serverError, onSave }: PriceInputProps) {
  const [text, setText] = useState(formatThousands(price));
  const [error, setError] = useState<string | null>(null);
  const shownError = error ?? serverError;

  function commit() {
    // Disabling the field while saving can blur it: that blur must not send the price twice.
    if (disabled) return;
    const value = parsePriceInput(text);
    if (value === null) {
      setError("Harga wajib diisi");
      return;
    }
    const result = templatePriceField.safeParse(value);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Harga tidak valid");
      return;
    }
    setError(null);
    if (result.data !== price) onSave(result.data);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      commit();
    } else if (event.key === "Escape") {
      setText(formatThousands(price));
      setError(null);
    }
  }

  return (
    <div className="w-36">
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">
          Rp
        </span>
        <Input
          id={id}
          aria-label={label}
          inputMode="numeric"
          autoComplete="off"
          value={text}
          disabled={disabled}
          aria-invalid={!!shownError}
          aria-describedby={shownError ? `${id}-error` : undefined}
          onChange={(event) => {
            setText(formatPriceInput(event.target.value));
            setError(null);
          }}
          onBlur={commit}
          onKeyDown={onKeyDown}
          className="pl-9 text-right tabular-nums"
        />
      </div>
      {shownError ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-destructive">
          {shownError}
        </p>
      ) : null}
    </div>
  );
}
