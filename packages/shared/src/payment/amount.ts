/** Rupiah amounts of the payment form (docs/features/12-pembayaran.md §8, rule 11). */

const rupiahFormat = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/** 150000 → "Rp150.000". */
export function formatRupiah(amount: number): string {
  return `Rp${rupiahFormat.format(amount)}`;
}

/**
 * What the admin typed in the amount field → whole rupiah, or null when there is no digit.
 * Everything that is not a digit is ignored ("Rp150.000" → 150000), so pasting a formatted
 * amount works too.
 */
export function parseRupiahInput(text: string): number | null {
  const digits = text.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  if (digits === "") return null;
  // Longer than any allowed amount: keep it a (too large) number instead of losing precision.
  return Number(digits.slice(0, 12));
}

/**
 * Rule 11: the amount a NEW payment starts with. The template price for the first payment,
 * what is still missing after a down payment, the price again once the total reached it
 * (e.g. an extension), and nothing when the template has no price.
 */
export function defaultPaymentAmount(templatePrice: number, total: number): number | null {
  if (templatePrice <= 0) return null;
  if (total > 0 && total < templatePrice) return templatePrice - total;
  return templatePrice;
}
