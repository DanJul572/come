"use client";

import {
  PORTAL_EDIT_CONFLICT_MESSAGE,
  getCategory,
  getContentValidationMode,
  validateContent,
  type AnyCategoryDefinition,
  type ContentIssue,
  type EffectiveStatus,
  type InvitationContent,
  type InvitationDetail,
  type ValidationMode,
} from "@come/shared";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { MediaUploadScope } from "@/features/media";
import { isApiError } from "@/shared/lib/http";
import { cn } from "@/shared/lib/utils";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { getSectionForms } from "../../forms";
import { useEditBase } from "../../hooks/useEditBase";
import { contentIssuesOf, indexIssues, sameIssues } from "../../lib/content-paths";
import { useSaveContent } from "../../queries/mutations";
import { IssuesProvider } from "./issues-context";
import { SectionPanel } from "./SectionPanel";

/** The content being edited and the version it came from. */
export interface ContentVersion {
  content: InvitationContent;
  updatedAt: string;
}

/** What the editor needs to know about the invitation, from the admin or the portal API. */
export interface ContentSource extends ContentVersion {
  categoryCode: string;
  isDemo: boolean;
  effectiveStatus: EffectiveStatus;
}

export interface ContentEditorCoreProps {
  source: ContentSource;
  /** Saves and returns the stored version; errors are the API's (422, 409 EDIT_CONFLICT). */
  save: (input: ContentVersion) => Promise<ContentVersion>;
  /** Fetches the content again (after EDIT_CONFLICT). */
  onReload: () => Promise<ContentVersion | undefined>;
  /** Where images go: the admin's invitation, or the customer portal (fitur 15). */
  upload: { invitationId: string } | { portalToken: string };
  /** Who edits: the customer sees other texts and the save bar above the portal's tab bar. */
  audience?: "admin" | "customer";
  /** View only (an ended invitation in the portal): no switches, no inputs, no save bar. */
  readOnly?: boolean;
  /**
   * Increase to check the content as on activation and mark what is missing (after
   * "Aktifkan" failed). 0 = never asked.
   */
  fullCheckRequest?: number;
  onDirtyChange?: (dirty: boolean) => void;
}

interface ContentEditorProps {
  invitation: InvitationDetail;
  fullCheckRequest?: number;
  onDirtyChange?: (dirty: boolean) => void;
  /** Fetches the invitation again (after EDIT_CONFLICT). */
  onReload: () => Promise<InvitationDetail | undefined>;
}

/** Tab "Konten" of the admin and the demo editor (§4.2, §8, rules 8–11, 24–26), saved through the admin API. */
export function ContentEditor({ invitation, ...props }: ContentEditorProps) {
  const save = useSaveContent(invitation.id);
  const saveContent = useCallback((input: ContentVersion) => save.mutateAsync(input), [save]);
  return <ContentEditorCore {...props} source={invitation} save={saveContent} upload={{ invitationId: invitation.id }} />;
}

/**
 * The content editor itself: one panel per section, in the category's order. The
 * category's own schemas (@come/shared) check the content before it is sent, so the
 * editor shows the same messages as the API. Used by the admin (above) and by the
 * customer portal (docs/features/15-konten-customer.md).
 */
export function ContentEditorCore(props: ContentEditorCoreProps) {
  const category = getCategory(props.source.categoryCode);
  const forms = getSectionForms(props.source.categoryCode);
  if (!category || !forms) {
    return <Alert variant="error">Kategori {props.source.categoryCode} tidak dikenal oleh aplikasi ini.</Alert>;
  }
  return <Editor {...props} category={category} forms={forms} />;
}

function Editor({
  source,
  save,
  onReload,
  upload,
  audience = "admin",
  readOnly = false,
  fullCheckRequest = 0,
  onDirtyChange,
  category,
  forms,
}: ContentEditorCoreProps & { category: AnyCategoryDefinition; forms: Readonly<Record<string, ComponentType>> }) {
  const form = useForm<InvitationContent>({ defaultValues: source.content });
  const { isDirty, isSubmitting } = form.formState;
  const edit = useEditBase(source.updatedAt, isDirty, () => form.reset(source.content));
  const customer = audience === "customer";

  const isDemo = source.isDemo;
  // Rule 8 (rule 24 for the demo): what saving requires.
  const saveMode: ValidationMode = isDemo ? "draft" : getContentValidationMode(source.effectiveStatus);

  const check = useCallback(
    (values: unknown, mode: ValidationMode): ContentIssue[] => {
      const result = validateContent(category, values, mode);
      return result.success ? [] : result.issues;
    },
    [category],
  );

  // null until a save or an activation failed; then the problems stay up to date while editing.
  const [checkMode, setCheckMode] = useState<ValidationMode | null>(null);
  const [errors, setErrors] = useState<ContentIssue[]>([]);
  // Rule 25: the demo is saved as a draft, but incomplete enabled sections are pointed out.
  const [warnings, setWarnings] = useState<ContentIssue[]>(() => (isDemo ? check(source.content, "full") : []));
  const [openSections, setOpenSections] = useState<ReadonlySet<string>>(
    () => new Set(category.sections.slice(0, 1).map((section) => section.key)),
  );
  const [status, setStatus] = useState<"idle" | "saved" | "conflict">("idle");
  // Fitur 05 §8: an image still uploading is not in the form yet, so saving waits for it.
  const [uploading, setUploading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const scrollTarget = useRef<string | null>(null);

  const checkModeRef = useRef(checkMode);
  checkModeRef.current = checkMode;

  /** Re-checks the current values with the active check mode (and the demo's warnings). */
  const recheck = useCallback(
    (values: unknown, mode: ValidationMode | null = checkModeRef.current) => {
      setErrors((previous) => {
        const next = mode ? check(values, mode) : [];
        return sameIssues(previous, next) ? previous : next;
      });
      if (isDemo) {
        setWarnings((previous) => {
          const next = check(values, "full");
          return sameIssues(previous, next) ? previous : next;
        });
      }
    },
    [check, isDemo],
  );

  useEffect(() => {
    const subscription = form.watch((values) => {
      recheck(values);
      setStatus((current) => (current === "saved" ? "idle" : current));
    });
    return () => subscription.unsubscribe();
  }, [form, recheck]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  /** Opens the sections with problems and scrolls to the first one. */
  const reveal = useCallback(
    (issues: readonly ContentIssue[]) => {
      const keys = new Set(issues.map((issue) => issue.section));
      const first = category.sections.find((section) => keys.has(section.key));
      if (!first) return;
      setOpenSections((previous) => new Set([...previous, ...keys]));
      scrollTarget.current = first.key;
    },
    [category],
  );

  // Scroll after the opened panels are rendered.
  useEffect(() => {
    if (!scrollTarget.current) return;
    document.getElementById(`section-${scrollTarget.current}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    scrollTarget.current = null;
  });

  // "Aktifkan" failed: show what activation needs.
  useEffect(() => {
    if (fullCheckRequest === 0) return;
    const found = check(form.getValues(), "full");
    setCheckMode("full");
    setErrors(found);
    reveal(found);
  }, [fullCheckRequest, check, form, reveal]);

  const onSubmit = form.handleSubmit(async (values) => {
    if (uploading || readOnly) return;
    setServerError(null);
    setStatus("idle");
    const blocking = check(values, saveMode);
    if (blocking.length > 0) {
      const mode = checkMode === "full" ? "full" : saveMode;
      setCheckMode(mode);
      setErrors(mode === saveMode ? blocking : check(values, mode));
      reveal(blocking);
      return;
    }
    try {
      const updated = await save({ content: values, updatedAt: edit.base });
      form.reset(updated.content);
      edit.setBase(updated.updatedAt);
      recheck(updated.content);
      setStatus("saved");
    } catch (error) {
      if (isApiError(error) && error.code === "EDIT_CONFLICT") {
        setStatus("conflict");
        return;
      }
      const issues = isApiError(error, 422) ? contentIssuesOf(error.details) : [];
      if (issues.length > 0) {
        setCheckMode((mode) => mode ?? saveMode);
        setErrors(issues);
        reveal(issues);
        return;
      }
      setServerError(error instanceof Error ? error.message : "Terjadi kesalahan. Silakan coba lagi.");
    }
  });

  async function reload() {
    const fresh = await onReload();
    if (fresh) {
      form.reset(fresh.content);
      edit.setBase(fresh.updatedAt);
      recheck(fresh.content);
    }
    setStatus("idle");
  }

  function undo() {
    // If the server moved on meanwhile, go back to ITS version, not the stale one.
    const target = edit.isStale ? source.content : (form.formState.defaultValues as InvitationContent);
    if (edit.isStale) edit.setBase(source.updatedAt);
    form.reset(target);
    recheck(target);
    setServerError(null);
    setStatus("idle");
  }

  const issues = useMemo(() => ({ errors: indexIssues(errors), warnings: indexIssues(warnings) }), [errors, warnings]);
  const warningSections = new Set(warnings.map((issue) => issue.section)).size;
  const allOpen = openSections.size === category.sections.length;

  return (
    <FormProvider {...form}>
      <MediaUploadScope {...upload} onBusyChange={setUploading}>
        <IssuesProvider value={issues}>
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <p className="max-w-2xl text-sm text-muted-foreground">
                {readOnly ? READ_ONLY_HINT : customer ? CUSTOMER_HINT : modeHint(isDemo, saveMode)}
              </p>
              <Button
                variant="outline"
                onClick={() =>
                  setOpenSections(allOpen ? new Set() : new Set(category.sections.map((section) => section.key)))
                }
              >
                {allOpen ? "Tutup semua" : "Buka semua"}
              </Button>
            </div>

            {category.sections.map((section) => {
              const SectionForm = forms[section.key];
              return (
                <SectionPanel
                  key={section.key}
                  section={section}
                  readOnly={readOnly}
                  open={openSections.has(section.key)}
                  onOpenChange={(open) =>
                    setOpenSections((previous) => {
                      const next = new Set(previous);
                      if (open) next.add(section.key);
                      else next.delete(section.key);
                      return next;
                    })
                  }
                >
                  {/* A disabled fieldset turns every input, upload and remove button inside off. */}
                  <fieldset disabled={readOnly} className="min-w-0 space-y-4">
                    {SectionForm ? <SectionForm /> : <p className="text-sm text-muted-foreground">Form belum tersedia.</p>}
                  </fieldset>
                </SectionPanel>
              );
            })}

            {/* Sticks to the bottom of the screen (§8), so saving is always one click away; in the
                portal above its tab bar (fitur 15). Not shown when the content is view only. */}
            {readOnly ? null : (
              <div
                className={cn(
                  "sticky z-20 -mx-4 border-t bg-background/95 px-4 py-3 shadow-[0_-4px_12px_-8px_rgb(0_0_0/0.15)] backdrop-blur",
                  customer ? "bottom-[var(--portal-bottom)]" : "bottom-0 md:-mx-6 md:px-6",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <SaveStatus
                    status={status}
                    serverError={serverError}
                    errorCount={errors.length}
                    activationOnly={checkMode === "full" && saveMode === "draft"}
                    warningSections={warningSections}
                    isDirty={isDirty}
                    uploading={uploading}
                    onReload={() => void reload()}
                    conflictMessage={customer ? PORTAL_EDIT_CONFLICT_MESSAGE : ADMIN_CONFLICT_MESSAGE}
                  />
                  <div className="flex w-full gap-2 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">
                    {isDirty ? (
                      <Button variant="ghost" onClick={undo} disabled={isSubmitting}>
                        Batalkan perubahan
                      </Button>
                    ) : null}
                    <Button type="submit" disabled={isSubmitting || !isDirty || uploading}>
                      {isSubmitting ? "Menyimpan…" : uploading ? "Menunggu upload selesai" : "Simpan Konten"}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </form>
        </IssuesProvider>
      </MediaUploadScope>
    </FormProvider>
  );
}

const ADMIN_CONFLICT_MESSAGE =
  "Undangan sudah diubah oleh admin lain atau customer. Muat ulang untuk melihat perubahan terbaru.";
const CUSTOMER_HINT =
  "Buka section untuk mengubah isinya. Isian bertanda * di section aktif harus lengkap agar bisa disimpan. Perubahan langsung tampil di undangan setelah disimpan.";
const READ_ONLY_HINT = "Undangan sudah berakhir, jadi isinya hanya bisa dilihat.";

function modeHint(isDemo: boolean, mode: ValidationMode): string {
  if (isDemo) {
    return "Undangan demo boleh disimpan walaupun belum lengkap. Section aktif yang belum lengkap ditandai kuning, karena tampil apa adanya di link demo.";
  }
  if (mode === "full") {
    return "Undangan ini sedang tayang (atau bisa tayang lagi), jadi isian bertanda * di section aktif harus lengkap agar bisa disimpan.";
  }
  return "Draf boleh disimpan walaupun belum lengkap. Isian bertanda * di section aktif wajib diisi sebelum undangan diaktifkan.";
}

function SaveStatus({
  status,
  serverError,
  errorCount,
  activationOnly,
  warningSections,
  isDirty,
  uploading,
  onReload,
  conflictMessage,
}: {
  status: "idle" | "saved" | "conflict";
  serverError: string | null;
  errorCount: number;
  activationOnly: boolean;
  warningSections: number;
  isDirty: boolean;
  uploading: boolean;
  onReload: () => void;
  conflictMessage: string;
}) {
  const base = "text-sm";
  if (status === "conflict") {
    return (
      <div role="alert" className={cn(base, "flex flex-wrap items-center gap-2 text-destructive")}>
        <span>{conflictMessage}</span>
        <Button variant="outline" onClick={onReload}>
          Muat Ulang
        </Button>
      </div>
    );
  }
  if (serverError) {
    return (
      <p role="alert" className={cn(base, "text-destructive")}>
        {serverError}
      </p>
    );
  }
  if (errorCount > 0) {
    return (
      <p role="status" className={cn(base, "text-destructive")}>
        {errorCount} isian perlu diperbaiki{activationOnly ? " sebelum undangan bisa diaktifkan" : ""}.
      </p>
    );
  }
  if (uploading) {
    return (
      <p role="status" className={cn(base, "text-muted-foreground")}>
        Menunggu upload selesai…
      </p>
    );
  }
  if (status === "saved") {
    return (
      <p role="status" className={cn(base, "text-green-700")}>
        Konten tersimpan.
      </p>
    );
  }
  if (isDirty) return <p className={cn(base, "text-muted-foreground")}>Ada perubahan yang belum disimpan.</p>;
  if (warningSections > 0) {
    return <p className={cn(base, "text-amber-700")}>{warningSections} section aktif belum lengkap.</p>;
  }
  return <p className={cn(base, "text-muted-foreground")}>Semua perubahan sudah tersimpan.</p>;
}
