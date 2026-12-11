import { MEDIA_FILE_TOO_LARGE_MESSAGE, type ApiErrorBody, type ApiSuccessBody, type MediaUpload } from "@come/shared";
import { ApiError } from "@/shared/lib/http";

/**
 * Where an upload goes: the admin endpoint with the invitation's id, or the customer portal,
 * whose endpoint already knows the invitation (docs/features/15-konten-customer.md rule 6).
 */
export type MediaUploadTarget = { kind: "admin"; invitationId: string } | { kind: "portal"; token: string };

export interface UploadMediaInput {
  file: File;
  target: MediaUploadTarget;
  /** Also create the link-preview JPEG (cover photo only, docs/features/05-media.md rule 6). */
  og?: boolean;
  /** 0–1, while the file is being sent. */
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
}

/**
 * POST /api/admin/media or /api/portal/:token/media. XMLHttpRequest instead of fetch: only XHR reports upload
 * progress. Failures become the same ApiError as apiRequest(); an abort rejects with
 * an AbortError like fetch does.
 */
export function uploadMedia({ file, target, og = false, onProgress, signal }: UploadMediaInput): Promise<MediaUpload> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Upload dibatalkan", "AbortError"));
      return;
    }
    const xhr = new XMLHttpRequest();
    xhr.open("POST", target.kind === "admin" ? "/api/admin/media" : `/api/portal/${encodeURIComponent(target.token)}/media`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    xhr.onload = () => {
      const payload = parseJson(xhr.responseText);
      if (xhr.status >= 200 && xhr.status < 300 && payload) {
        resolve((payload as ApiSuccessBody<MediaUpload>).data);
        return;
      }
      const error = (payload as Partial<ApiErrorBody> | null)?.error;
      if (error) {
        reject(new ApiError(xhr.status, error.code, error.message, error.details ?? []));
      } else if (xhr.status === 413) {
        // Rejected by a proxy (Nginx) before reaching the API: no JSON body.
        reject(new ApiError(413, "PAYLOAD_TOO_LARGE", MEDIA_FILE_TOO_LARGE_MESSAGE));
      } else {
        reject(new ApiError(xhr.status, "INTERNAL_ERROR", "Upload gagal. Silakan coba lagi."));
      }
    };
    xhr.onerror = () => reject(new ApiError(0, "NETWORK_ERROR", "Tidak dapat terhubung ke server. Periksa koneksi Anda."));
    xhr.onabort = () => reject(new DOMException("Upload dibatalkan", "AbortError"));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });

    const body = new FormData();
    if (target.kind === "admin") body.append("invitationId", target.invitationId);
    body.append("og", String(og));
    body.append("file", file); // last: the text fields are read before the file
    xhr.send(body);
  });
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
