import { formatThousands } from "@/shared/lib/format";

/**
 * Text typed in the price field → rupiah. Only digits count, so "150.000", "150000"
 * and "Rp 150.000" are all 150000. null = nothing typed.
 */
export function parsePriceInput(text: string): number | null {
  const digits = text.replace(/\D/g, "");
  return digits === "" ? null : Number(digits);
}

/** Re-formats while typing: "150000" → "150.000". Empty stays empty. */
export function formatPriceInput(text: string): string {
  const price = parsePriceInput(text);
  return price === null ? "" : formatThousands(price);
}
