"use client";

import {
  PORTAL_EDIT_CONFLICT_MESSAGE,
  RSVP_DEADLINE_AFTER_ENDS_AT_MESSAGE,
  RSVP_MAX_PAX_MAX,
  RSVP_MAX_PAX_MIN,
  SLUG_LOCKED_MESSAGE,
  suggestSlug,
  toWibDate,
  updatePortalSettingsSchema,
  type PortalSettings,
  type UpdatePortalSettingsInput,
} from "@come/shared";
import { useEffect, useState } from "react";
import { useForm, useWatch, type Path } from "react-hook-form";
import { SlugStatus, useEditBase } from "@/features/invitation";
import { PreviewPlayButton } from "@/features/music";
import { applyApiError } from "@/shared/lib/form-errors";
import { formatDay } from "@/shared/lib/format";
import { isApiError } from "@/shared/lib/http";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import { Select } from "@/shared/ui/select";
import { Switch } from "@/shared/ui/switch";
import { usePortalMusic, usePortalSettings, useSavePortalSettings } from "../queries/usePortalContent";

interface SettingsValues {
  slug: string;
  /** "" = empty; otherwise YYYY-MM-DD as given by <input type="date">. */
  rsvpDeadline: string;
  rsvpMaxPax: number;
  /** "" = no music. */
  musicId: string;
  musicEnabled: boolean;
}

const FIELDS: readonly Path<SettingsValues>[] = ["slug", "rsvpDeadline", "rsvpMaxPax", "musicId", "musicEnabled"];

function valuesOf(settings: PortalSettings): SettingsValues {
  return {
    slug: settings.slug,
    rsvpDeadline: settings.rsvpDeadline ? toWibDate(settings.rsvpDeadline) : "",
    rsvpMaxPax: settings.rsvpMaxPax,
    musicId: settings.musicId ?? "",
    musicEnabled: settings.musicEnabled,
  };
}

interface PortalSettingsTabProps {
  token: string;
  onDirtyChange: (dirty: boolean) => void;
}

/**
 * Pengaturan in the portal (docs/features/15-konten-customer.md rule 5): music, RSVP and
 * the slug while it is not locked yet. Template, end date and customer data stay with
 * the admin.
 */
export function PortalSettingsTab({ token, onDirtyChange }: PortalSettingsTabProps) {
  const settings = usePortalSettings(token);
  if (settings.isPending) return <p className="py-8 text-center text-sm text-muted-foreground">Memuat pengaturan…</p>;
  if (settings.isError) return <LoadError message={settings.error.message} onRetry={() => void settings.refetch()} />;
  return (
    <SettingsForm
      token={token}
      settings={settings.data}
      onReload={async () => (await settings.refetch()).data}
      onDirtyChange={onDirtyChange}
    />
  );
}

function SettingsForm({
  token,
  settings,
  onReload,
  onDirtyChange,
}: {
  token: string;
  settings: PortalSettings;
  onReload: () => Promise<PortalSettings | undefined>;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const save = useSavePortalSettings(token);
  const music = usePortalMusic(token);
  const [saved, setSaved] = useState(false);
  const [conflict, setConflict] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    setValue,
    reset,
    control,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SettingsValues>({ defaultValues: valuesOf(settings) });
  const [slug, musicId, musicEnabled] = useWatch({
    control,
    name: ["slug", "musicId", "musicEnabled"],
  });
  const edit = useEditBase(settings.updatedAt, isDirty, () => reset(valuesOf(settings)));
  const readOnly = settings.readOnly;
  const endsAt = settings.endsAt ? toWibDate(settings.endsAt) : "";
  const suggestion = settings.slugLocked ? "" : suggestSlug(settings.title);
  const options = music.data ?? [];
  const chosen = options.find((item) => item.id === musicId);

  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  /** Same as the admin: choosing a music switches it on, "Tanpa musik" switches it off. */
  function chooseMusic(next: string) {
    clearErrors(["musicId", "musicEnabled"]);
    setValue("musicId", next, { shouldDirty: true });
    if (next === "") setValue("musicEnabled", false, { shouldDirty: true });
    else if (musicId === "") setValue("musicEnabled", true, { shouldDirty: true });
  }

  const onSubmit = handleSubmit(async (values) => {
    setSaved(false);
    setConflict(false);
    const input: UpdatePortalSettingsInput = {
      slug: values.slug,
      rsvpDeadline: values.rsvpDeadline || null,
      rsvpMaxPax: Number.isNaN(values.rsvpMaxPax) ? 0 : values.rsvpMaxPax,
      musicId: values.musicId || null,
      musicEnabled: values.musicEnabled,
      updatedAt: edit.base,
    };
    const parsed = updatePortalSettingsSchema.safeParse(input);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "") as Path<SettingsValues>;
        if (FIELDS.includes(field)) setError(field, { type: "client", message: issue.message });
      }
      return;
    }
    if (input.rsvpDeadline && endsAt && input.rsvpDeadline > endsAt) {
      setError("rsvpDeadline", {
        type: "client",
        message: RSVP_DEADLINE_AFTER_ENDS_AT_MESSAGE,
      });
      return;
    }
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
  });

  function undo() {
    if (edit.isStale) {
      reset(valuesOf(settings));
      edit.setBase(settings.updatedAt);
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
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <fieldset disabled={readOnly} className="min-w-0 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Alamat undangan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <FormField id="portal-slug" label="Slug" error={errors.slug?.message}>
              <Input
                id="portal-slug"
                autoComplete="off"
                autoCapitalize="none"
                disabled={settings.slugLocked}
                aria-invalid={!!errors.slug}
                aria-describedby="portal-slug-error portal-slug-status"
                {...register("slug")}
              />
              {settings.slugLocked ? (
                <p className="text-sm text-muted-foreground">{SLUG_LOCKED_MESSAGE}, karena link sudah dibagikan.</p>
              ) : (
                <>
                  <SlugStatus id="portal-slug-status" slug={slug} initialSlug={settings.slug} portalToken={token} />
                  {suggestion && suggestion !== slug.trim().toLowerCase() ? (
                    <Button
                      variant="ghost"
                      className="h-auto min-h-9 px-2 text-sm"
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
            <CardTitle>RSVP</CardTitle>
            <CardDescription>
              Batas RSVP berlaku sampai pukul 23.59 WIB pada tanggal itu
              {endsAt ? `, paling lambat ${formatDay(endsAt)} (tanggal berakhir undangan)` : ""}.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField id="portal-rsvpDeadline" label="Batas RSVP (opsional)" error={errors.rsvpDeadline?.message}>
              <Input
                id="portal-rsvpDeadline"
                type="date"
                max={endsAt || undefined}
                aria-invalid={!!errors.rsvpDeadline}
                aria-describedby="portal-rsvpDeadline-error"
                {...register("rsvpDeadline")}
              />
            </FormField>
            <FormField id="portal-rsvpMaxPax" label="Maks. orang per RSVP" error={errors.rsvpMaxPax?.message}>
              <Input
                id="portal-rsvpMaxPax"
                type="number"
                inputMode="numeric"
                min={RSVP_MAX_PAX_MIN}
                max={RSVP_MAX_PAX_MAX}
                aria-invalid={!!errors.rsvpMaxPax}
                aria-describedby="portal-rsvpMaxPax-error"
                {...register("rsvpMaxPax", { valueAsNumber: true })}
              />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Musik</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField id="portal-musicId" label="Musik latar" error={errors.musicId?.message}>
              <div className="flex items-start gap-2">
                <Select
                  id="portal-musicId"
                  value={music.isSuccess ? musicId : ""}
                  disabled={!music.isSuccess}
                  aria-invalid={!!errors.musicId}
                  aria-describedby="portal-musicId-error"
                  onChange={(event) => chooseMusic(event.target.value)}
                >
                  <option value="">{music.isPending ? "Memuat musik…" : "Tanpa musik"}</option>
                  {options.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                      {item.isActive ? "" : " (tidak tersedia lagi)"}
                    </option>
                  ))}
                </Select>
                {chosen ? <PreviewPlayButton url={chosen.url} title={chosen.title} className="mt-1 sm:mt-0" /> : null}
              </div>
              {music.isError ? (
                <p role="alert" className="text-sm text-destructive">
                  Daftar musik gagal dimuat.{" "}
                  <button type="button" className="underline" onClick={() => void music.refetch()}>
                    Coba lagi
                  </button>
                </p>
              ) : null}
            </FormField>
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <Switch
                  id="portal-musicEnabled"
                  checked={musicEnabled}
                  disabled={musicId === ""}
                  onCheckedChange={(checked) => {
                    clearErrors("musicEnabled");
                    setValue("musicEnabled", checked, { shouldDirty: true });
                  }}
                  aria-describedby="portal-musicEnabled-note portal-musicEnabled-error"
                />
                <Label htmlFor="portal-musicEnabled">Musik aktif</Label>
              </div>
              <p id="portal-musicEnabled-note" className="text-sm text-muted-foreground">
                Musik diputar setelah tamu membuka undangan.
              </p>
              {errors.musicEnabled ? (
                <p id="portal-musicEnabled-error" className="text-sm text-destructive">
                  {errors.musicEnabled.message}
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </fieldset>

      <p className="text-sm text-muted-foreground">
        Template, tanggal berakhir, dan data pemesan diatur oleh admin. Hubungi admin jika perlu diubah.
      </p>

      {readOnly ? null : (
        <div className="sticky bottom-[var(--portal-bottom)] z-20 -mx-4 space-y-2 border-t bg-background/95 px-4 py-3 shadow-[0_-4px_12px_-8px_rgb(0_0_0/0.15)] backdrop-blur">
          {saved && !isDirty ? (
            <p role="status" className="text-sm text-green-700">
              Pengaturan tersimpan.
            </p>
          ) : null}
          {conflict ? (
            <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
              <span>{PORTAL_EDIT_CONFLICT_MESSAGE}</span>
              <Button variant="outline" onClick={() => void reload()}>
                Muat Ulang
              </Button>
            </div>
          ) : null}
          {errors.root?.server ? (
            <p role="alert" className="text-sm text-destructive">
              {errors.root.server.message}
            </p>
          ) : null}
          <div className="flex gap-2 [&>*]:flex-1 sm:[&>*]:flex-none sm:justify-end">
            {isDirty ? (
              <Button variant="ghost" onClick={undo} disabled={isSubmitting}>
                Batalkan perubahan
              </Button>
            ) : null}
            <Button type="submit" disabled={isSubmitting || !isDirty}>
              {isSubmitting ? "Menyimpan…" : "Simpan Pengaturan"}
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
