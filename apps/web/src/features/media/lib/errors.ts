import { isApiError } from "@/shared/lib/http";

/** An upload error as one short line for the field. */
export function uploadErrorMessage(error: unknown): string {
  if (isApiError(error)) return error.details[0]?.message ?? error.message;
  return "Upload gagal. Silakan coba lagi.";
}

export function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}
