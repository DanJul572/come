"use client";

import { GUEST_LINK_INACTIVE_NOTICE, buildNamedInvitationLink, tidyFreeGuestName, FREE_GUEST_NAME_MAX } from "@come/shared";
import { useId, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { CopyButton } from "@/shared/ui/copy-button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

interface PublicLinkToolsProps {
  /** https://domain.com/<slug>. */
  publicUrl: string;
  invitationActive: boolean;
}

/**
 * "Link Umum" (docs/features/10-whatsapp.md rule 21): the link without a name for
 * WhatsApp groups, and a ?to=<nama> link for a guest who is not on the list. Built in
 * the browser, no endpoint.
 */
export function PublicLinkTools({ publicUrl, invitationActive }: PublicLinkToolsProps) {
  const [name, setName] = useState("");
  const inputId = useId();
  const named = tidyFreeGuestName(name) ? buildNamedInvitationLink(publicUrl, name) : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Link Umum</CardTitle>
        <CardDescription>Untuk grup WhatsApp atau tamu yang tidak ada di daftar tamu.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {invitationActive ? null : (
          <p className="rounded-md border border-amber-500/40 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {GUEST_LINK_INACTIVE_NOTICE}
          </p>
        )}
        <div className="space-y-2">
          <p className="text-sm font-medium">Link umum (sapaan umum)</p>
          <p className="font-mono text-sm break-all text-muted-foreground">{publicUrl}</p>
          <CopyButton text={publicUrl} label="Salin Link Umum" />
        </div>
        <div className="space-y-2">
          <Label htmlFor={inputId}>Buat link dengan nama</Label>
          <Input
            id={inputId}
            value={name}
            maxLength={FREE_GUEST_NAME_MAX * 2}
            placeholder="Contoh: Keluarga Bapak Ahmad"
            onChange={(event) => setName(event.target.value)}
          />
          {named ? (
            <>
              <p className="font-mono text-sm break-all text-muted-foreground">{named}</p>
              <CopyButton text={named} label="Salin Link dengan Nama" />
            </>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
