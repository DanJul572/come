"use client";

import {
  RSVP_MAX_PAX_MAX,
  RSVP_MAX_PAX_MIN,
  SLUG_LOCKED_MESSAGE,
  formatPhone,
  suggestSlug,
  toWibDate,
  todayWib,
  updateInvitationSettingsSchema,
  type InvitationDetail,
  type UpdateInvitationSettingsInput,
} from "@come/shared";
import { useEffect, useState } from "react";
import { useForm, useWatch, type Path } from "react-hook-form";
import { MusicSelect } from "@/features/music";
import { useTemplates } from "@/features/template";
import { applyApiError } from "@/shared/lib/form-errors";
import { isApiError } from "@/shared/lib/http";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Select } from "@/shared/ui/select";
import { Switch } from "@/shared/ui/switch";
import { useEditBase } from "../hooks/useEditBase";
import { useSaveSettings } from "../queries/mutations";
import { SlugStatus } from "./SlugStatus";

interface SettingsValues {
  templateSlug: string;
  slug: string;
  /** "" = empty; otherwise YYYY-MM-DD as given by <input type="date">. */
  endsAt: string;
  rsvpDeadline: string;
  rsvpMaxPax: number;
  /** "" = no music. */
  musicId: string;
  musicEnabled: boolean;
  customerName: string;
  customerPhone: string;
}

const FIELDS: readonly Path<SettingsValues>[] = [
  "templateSlug",
  "slug",
  "endsAt",
  "rsvpDeadline",
  "rsvpMaxPax",
  "musicId",
  "musicEnabled",
  "customerName",
  "customerPhone",
];

function valuesOf(invitation: InvitationDetail): SettingsValues {
  return {
    templateSlug: invitation.templateSlug ?? "",
    slug: invitation.slug ?? "",
    endsAt: invitation.endsAt ? toWibDate(invitation.endsAt) : "",
    rsvpDeadline: invitation.rsvpDeadline ? toWibDate(invitation.rsvpDeadline) : "",
    rsvpMaxPax: invitation.rsvpMaxPax,
    musicId: invitation.musicId ?? "",
    musicEnabled: invitation.musicEnabled,
    customerName: invitation.customerName ?? "",
    customerPhone: invitation.customerPhone ? formatPhone(invitation.customerPhone) : "",
  };
}

/**
 * Tab "Pengaturan" (§8): template, slug, end date, RSVP, music (docs/features/06-musik.md)
 * and customer data. The same shared schema as the API runs before sending.
 */
export function SettingsForm({
  invitation,
  onReload,
  onDirtyChange,
}: {
  invitation: InvitationDetail;
  onReload: () => Promise<InvitationDetail | undefined>;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const save = useSaveSettings(invitation.id);
  const templates = useTemplates({ category: invitation.categoryCode });
  const [saved, setSaved] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [pendingExpire, setPendingExpire] = useState<UpdateInvitationSettingsInput | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    setValue,
    reset,
    control,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SettingsValues>({ defaultValues: valuesOf(invitation) });
  const [slug, endsAt, musicId, musicEnabled] = useWatch({
    control,
    name: ["slug", "endsAt", "musicId", "musicEnabled"],
  });
  const edit = useEditBase(invitation.updatedAt, isDirty, () => reset(valuesOf(invitation)));

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const today = todayWib();
  const suggestion = invitation.slugLocked ? "" : suggestSlug(invitation.title);
  // Rule 7: active templates of the category, plus the current one even if it was deactivated.
  const templateOptions = (templates.data ?? []).filter(
    (template) => template.slug === invitation.templateSlug || (template.isActive && template.isAvailable),
  );

  /** §8: choosing a music from "Tanpa musik" switches it on; "Tanpa musik" switches it off. */
  function chooseMusic(next: string) {
    clearErrors(["musicId", "musicEnabled"]);
    setValue("musicId", next, { shouldDirty: true });
    if (next === "") setValue("musicEnabled", false, { shouldDirty: true });
    else if (musicId === "") setValue("musicEnabled", true, { shouldDirty: true });
  }

  async function send(input: UpdateInvitationSettingsInput) {
    try {
      const updated = await save.mutateAsync(input);
      reset(valuesOf(updated));
      edit.setBase(updated.updatedAt);
      setSaved(true);
    } catch (error) {
      if (isApiError(error) && error.code === "EDIT_CONFLICT") {
        setConflict(true);
        return;
      }
      applyApiError(error, setError, FIELDS);
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    setSaved(false);
    setConflict(false);
    const input: UpdateInvitationSettingsInput = {
      templateSlug: values.templateSlug,
      slug: values.slug,
      endsAt: values.endsAt || null,
      rsvpDeadline: values.rsvpDeadline || null,
      rsvpMaxPax: Number.isNaN(values.rsvpMaxPax) ? 0 : values.rsvpMaxPax,
      musicId: values.musicId || null,
      musicEnabled: values.musicEnabled,
      customerName: values.customerName,
      customerPhone: values.customerPhone,
      updatedAt: edit.base,
    };
    const parsed = updateInvitationSettingsSchema.safeParse(input);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "") as Path<SettingsValues>;
        if (FIELDS.includes(field)) setError(field, { type: "client", message: issue.message });
      }
      return;
    }
    // Rule 16: moving the end date of a live invitation into the past ends it at once.
    const original = valuesOf(invitation).endsAt;
    if (invitation.status === "ACTIVE" && input.endsAt && input.endsAt < today && input.endsAt !== original) {
      setPendingExpire(input);
      return;
    }
    await send(input);
  });

  function undo() {
    // If the server moved on meanwhile, go back to ITS version, not the stale one.
    if (edit.isStale) {
      reset(valuesOf(invitation));
      edit.setBase(invitation.updatedAt);
    } else {
      reset();
    }
  }

  async function reload() {
    const fresh = await onReload();
    if (fresh) {
      reset(valuesOf(fresh));
      edit.setBase(fresh.updatedAt);
    }
    setConflict(false);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Template & alamat</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormField id="templateSlug" label="Template" error={errors.templateSlug?.message}>
            <Select id="templateSlug" aria-invalid={!!errors.templateSlug} aria-describedby="templateSlug-error" {...register("templateSlug")}>
              {templateOptions.map((template) => (
                <option key={template.slug} value={template.slug}>
                  {template.name}
                  {!template.isAvailable ? " (dihapus dari kode)" : !template.isActive ? " (nonaktif)" : ""}
                </option>
              ))}
            </Select>
            <p className="text-sm text-muted-foreground">Mengganti template tidak mengubah konten.</p>
          </FormField>

          <FormField id="settings-slug" label="Slug" error={errors.slug?.message}>
            <Input
              id="settings-slug"
              autoComplete="off"
              disabled={invitation.slugLocked}
              aria-invalid={!!errors.slug}
              aria-describedby="settings-slug-error settings-slug-status"
              {...register("slug")}
            />
            {invitation.slugLocked ? (
              <p className="text-sm text-muted-foreground">{SLUG_LOCKED_MESSAGE}, karena link sudah dibagikan.</p>
            ) : (
              <>
                <SlugStatus
                  id="settings-slug-status"
                  slug={slug}
                  invitationId={invitation.id}
                  initialSlug={invitation.slug ?? undefined}
                />
                {suggestion && suggestion !== slug.trim().toLowerCase() ? (
                  <Button
                    variant="ghost"
                    className="h-7 px-2 text-sm"
                    onClick={() => setValue("slug", suggestion, { shouldDirty: true })}
                  >
                    Pakai saran: <span className="font-mono">{suggestion}</span>
                  </Button>
                ) : null}
              </>
            )}
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Masa aktif & RSVP</CardTitle>
          <CardDescription>Tanggal berakhir dan batas RSVP berlaku sampai pukul 23.59 WIB pada tanggal itu.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <FormField id="endsAt" label="Tanggal berakhir" error={errors.endsAt?.message}>
            <Input id="endsAt" type="date" aria-invalid={!!errors.endsAt} aria-describedby="endsAt-error" {...register("endsAt")} />
          </FormField>
          <FormField id="rsvpDeadline" label="Batas RSVP (opsional)" error={errors.rsvpDeadline?.message}>
            <Input
              id="rsvpDeadline"
              type="date"
              max={endsAt || undefined}
              aria-invalid={!!errors.rsvpDeadline}
              aria-describedby="rsvpDeadline-error"
              {...register("rsvpDeadline")}
            />
          </FormField>
          <FormField id="rsvpMaxPax" label="Maks. orang per RSVP" error={errors.rsvpMaxPax?.message}>
            <Input
              id="rsvpMaxPax"
              type="number"
              inputMode="numeric"
              min={RSVP_MAX_PAX_MIN}
              max={RSVP_MAX_PAX_MAX}
              aria-invalid={!!errors.rsvpMaxPax}
              aria-describedby="rsvpMaxPax-error"
              {...register("rsvpMaxPax", { valueAsNumber: true })}
            />
          </FormField>
          {invitation.status === "DRAFT" && endsAt && endsAt < today ? (
            <Alert variant="warning" className="sm:col-span-3">
              Tanggal berakhir sudah lewat, undangan belum bisa diaktifkan.
            </Alert>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Musik</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormField id="musicId" label="Musik latar" error={errors.musicId?.message}>
            <MusicSelect
              id="musicId"
              value={musicId}
              onChange={chooseMusic}
              savedMusicId={invitation.musicId}
              invalid={!!errors.musicId}
              describedBy="musicId-error"
            />
          </FormField>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Switch
                id="musicEnabled"
                checked={musicEnabled}
                disabled={musicId === ""}
                onCheckedChange={(checked) => {
                  clearErrors("musicEnabled");
                  setValue("musicEnabled", checked, { shouldDirty: true });
                }}
                aria-describedby="musicEnabled-note musicEnabled-error"
              />
              <Label htmlFor="musicEnabled">Musik aktif</Label>
            </div>
            <p id="musicEnabled-note" className="text-sm text-muted-foreground">
              Musik mulai diputar setelah tamu menekan &quot;Buka Undangan&quot;. Matikan untuk menyimpan pilihan musik
              tanpa memutarnya.
            </p>
            {errors.musicEnabled ? (
              <p id="musicEnabled-error" className="text-sm text-destructive">
                {errors.musicEnabled.message}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Data pemesan</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <FormField id="settings-customerName" label="Nama pemesan" error={errors.customerName?.message}>
            <Input
              id="settings-customerName"
              autoComplete="off"
              aria-invalid={!!errors.customerName}
              aria-describedby="settings-customerName-error"
              {...register("customerName")}
            />
          </FormField>
          <FormField id="settings-customerPhone" label="Nomor WA pemesan" error={errors.customerPhone?.message}>
            <Input
              id="settings-customerPhone"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              placeholder="0812-3456-7890"
              aria-invalid={!!errors.customerPhone}
              aria-describedby="settings-customerPhone-error"
              {...register("customerPhone")}
            />
          </FormField>
        </CardContent>
      </Card>

      {/* Feedback sits next to the save button so it stays in view after saving. */}
      {saved && !isDirty ? <Alert variant="success">Pengaturan berhasil disimpan.</Alert> : null}
      {conflict ? (
        <Alert variant="error" className="flex flex-wrap items-center justify-between gap-2">
          <span>Undangan sudah diubah oleh admin lain atau customer. Muat ulang untuk melihat perubahan terbaru.</span>
          <Button variant="outline" onClick={() => void reload()}>
            Muat Ulang
          </Button>
        </Alert>
      ) : null}
      {errors.root?.server ? <Alert variant="error">{errors.root.server.message}</Alert> : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting || !isDirty}>
          {isSubmitting ? "Menyimpan…" : "Simpan Pengaturan"}
        </Button>
        {isDirty ? (
          <Button variant="ghost" onClick={undo} disabled={isSubmitting}>
            Batalkan perubahan
          </Button>
        ) : null}
      </div>

      <Dialog
        open={pendingExpire !== null}
        onClose={() => setPendingExpire(null)}
        title="Undangan akan langsung berakhir"
        description="Tanggal berakhir yang dipilih sudah lewat. Setelah disimpan, tamu akan melihat halaman “Undangan sudah berakhir”. Undangan aktif lagi jika tanggalnya dimundurkan ke masa depan."
      >
        <DialogFooter>
          <Button variant="outline" onClick={() => setPendingExpire(null)}>
            Batal
          </Button>
          <Button
            onClick={async () => {
              const input = pendingExpire;
              setPendingExpire(null);
              if (input) await send(input);
            }}
          >
            Simpan & Akhiri
          </Button>
        </DialogFooter>
      </Dialog>
    </form>
  );
}
