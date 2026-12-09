"use client";

import { getTemplatesOfCategory, updateDemoMusicSchema, type InvitationDetail } from "@come/shared";
import { useEffect, useState } from "react";
import { MusicSelect } from "@/features/music";
import { ApiError } from "@/shared/lib/http";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { FormField } from "@/shared/ui/form-field";
import { Label } from "@/shared/ui/label";
import { Switch } from "@/shared/ui/switch";
import { useSaveDemoMusic } from "../queries/mutations";

type Field = "musicId" | "musicEnabled";

/**
 * "Musik Demo" (docs/features/07-tampilan-undangan.md §6): the music of every demo link
 * of the category. The demo has no settings tab, so this card saves on its own, apart
 * from the content, with the same rules as the settings tab (06 rule 11).
 */
export function DemoMusicCard({ demo }: { demo: InvitationDetail }) {
  const save = useSaveDemoMusic(demo.categoryCode);
  const [musicId, setMusicId] = useState(demo.musicId ?? "");
  const [musicEnabled, setMusicEnabled] = useState(demo.musicEnabled);
  const [errors, setErrors] = useState<Partial<Record<Field | "form", string>>>({});
  const [saved, setSaved] = useState(false);

  // Another tab may change it meanwhile: show the server's value whenever it changes.
  useEffect(() => {
    setMusicId(demo.musicId ?? "");
    setMusicEnabled(demo.musicEnabled);
  }, [demo.musicId, demo.musicEnabled]);

  const dirty = musicId !== (demo.musicId ?? "") || musicEnabled !== demo.musicEnabled;
  const firstTemplate = getTemplatesOfCategory(demo.categoryCode)[0];

  /** Same switch behaviour as the settings tab (06 §8). */
  function chooseMusic(next: string) {
    setErrors({});
    setSaved(false);
    if (next === "") setMusicEnabled(false);
    else if (musicId === "") setMusicEnabled(true);
    setMusicId(next);
  }

  async function onSave() {
    setSaved(false);
    const parsed = updateDemoMusicSchema.safeParse({ musicId: musicId || null, musicEnabled });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message])));
      return;
    }
    try {
      await save.mutateAsync(parsed.data);
      setErrors({});
      setSaved(true);
    } catch (error) {
      if (error instanceof ApiError && error.details.length > 0) {
        setErrors(Object.fromEntries(error.details.map((detail) => [detail.path, detail.message])));
      } else {
        setErrors({ form: error instanceof Error ? error.message : "Gagal menyimpan. Silakan coba lagi." });
      }
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Musik Demo</CardTitle>
        <CardDescription>
          Diputar di semua link demo template {demo.categoryLabel} setelah &quot;Buka Undangan&quot; ditekan. Disimpan
          terpisah dari konten.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <FormField id="demo-musicId" label="Musik latar" error={errors.musicId}>
          <MusicSelect
            id="demo-musicId"
            value={musicId}
            onChange={chooseMusic}
            savedMusicId={demo.musicId}
            invalid={!!errors.musicId}
            describedBy="demo-musicId-error"
          />
        </FormField>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Switch
              id="demo-musicEnabled"
              checked={musicEnabled}
              disabled={musicId === ""}
              onCheckedChange={(checked) => {
                setErrors({});
                setSaved(false);
                setMusicEnabled(checked);
              }}
              aria-describedby="demo-musicEnabled-error"
            />
            <Label htmlFor="demo-musicEnabled">Musik aktif</Label>
          </div>
          {errors.musicEnabled ? (
            <p id="demo-musicEnabled-error" className="text-sm text-destructive">
              {errors.musicEnabled}
            </p>
          ) : null}
        </div>
        {errors.form ? <Alert variant="error">{errors.form}</Alert> : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void onSave()} disabled={!dirty || save.isPending}>
            {save.isPending ? "Menyimpan…" : "Simpan Musik"}
          </Button>
          {saved && !dirty ? (
            <span role="status" className="text-sm text-muted-foreground">
              Tersimpan.
            </span>
          ) : null}
          {firstTemplate ? (
            <a
              href={`/demo/${firstTemplate.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm underline underline-offset-4"
            >
              Buka demo {firstTemplate.name}
            </a>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
