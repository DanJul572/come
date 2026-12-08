"use client";

import type { MediaUpload } from "@come/shared";
import { useCallback } from "react";
import { uploadMedia } from "../api/media.api";
import { useMediaUploadScope } from "../components/MediaUploadScope";

export interface UploadOptions {
  og?: boolean;
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
}

/**
 * Uploads one image for the invitation of the surrounding <MediaUploadScope>. Not a
 * React Query mutation: each field runs several uploads at once with their own
 * progress, and nothing in the query cache changes.
 */
export function useUploadMedia(): (file: File, options?: UploadOptions) => Promise<MediaUpload> {
  const { invitationId } = useMediaUploadScope();
  return useCallback((file, options = {}) => uploadMedia({ file, invitationId, ...options }), [invitationId]);
}
