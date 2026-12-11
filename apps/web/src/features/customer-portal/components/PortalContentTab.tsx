"use client";

import { useCallback } from "react";
import { ContentEditorCore, type ContentVersion } from "@/features/invitation";
import { LoadError } from "@/shared/ui/load-error";
import { usePortalContent, useSavePortalContent } from "../queries/usePortalContent";

interface PortalContentTabProps {
  token: string;
  /** Bumped when publishing failed on content: the editor marks what is missing (fitur 16). */
  fullCheckRequest?: number;
  onDirtyChange: (dirty: boolean) => void;
}

/**
 * Tab Konten (docs/features/15-konten-customer.md): the admin's content editor, saved
 * through the portal. View only once the invitation ended (rule 2).
 */
export function PortalContentTab({ token, fullCheckRequest = 0, onDirtyChange }: PortalContentTabProps) {
  const content = usePortalContent(token);
  const save = useSavePortalContent(token);
  const saveContent = useCallback((input: ContentVersion) => save.mutateAsync(input), [save]);
  const reload = useCallback(async () => (await content.refetch()).data, [content]);

  if (content.isPending) return <p className="py-8 text-center text-sm text-muted-foreground">Memuat isi undangan…</p>;
  if (content.isError) return <LoadError message={content.error.message} onRetry={() => void content.refetch()} />;

  const data = content.data;
  return (
    <ContentEditorCore
      source={{ ...data, isDemo: false }}
      save={saveContent}
      onReload={reload}
      upload={{ portalToken: token }}
      audience="customer"
      readOnly={data.readOnly}
      fullCheckRequest={fullCheckRequest}
      onDirtyChange={onDirtyChange}
    />
  );
}
