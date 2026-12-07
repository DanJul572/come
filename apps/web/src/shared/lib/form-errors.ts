import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiError } from "./http";

/**
 * Shows an API error inside a react-hook-form form:
 * - errors with `details` for known fields appear under those fields;
 * - everything else becomes a form-level message (errors.root.server).
 */
export function applyApiError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): void {
  if (error instanceof ApiError) {
    const fieldDetails = error.details.filter((detail) => fields.includes(detail.path as Path<T>));
    for (const detail of fieldDetails) {
      setError(detail.path as Path<T>, { type: "server", message: detail.message });
    }
    if (fieldDetails.length > 0) return;
    setError("root.server", { type: "server", message: error.message });
    return;
  }
  setError("root.server", { type: "server", message: "Terjadi kesalahan. Silakan coba lagi." });
}
