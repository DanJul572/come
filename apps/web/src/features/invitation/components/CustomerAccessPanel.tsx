"use client";

import type { InvitationDetail } from "@come/shared";
import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { CopyButton } from "@/shared/ui/copy-button";
import { LoadError } from "@/shared/ui/load-error";
import { buildCustomerAccessMessage } from "../lib/access-message";
import { usePortalAccess } from "../queries/useInvitation";

/**
 * Tab "Akses Customer" (docs/features/11-portal-customer.md §8, simple version built in
 * fitur 04): preview link, portal link and PIN. "Buat PIN Baru" comes with fitur 11.
 */
export function CustomerAccessPanel({ invitation }: { invitation: InvitationDetail }) {
  const access = usePortalAccess(invitation.id);
  const [showPin, setShowPin] = useState(false);

  if (access.isPending) return <p className="text-sm text-muted-foreground">Memuat…</p>;
  if (access.isError) return <LoadError message={access.error.message} onRetry={() => void access.refetch()} />;
  const { previewUrl, publicUrl, portalUrl, pin } = access.data;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Link preview</CardTitle>
          <CardDescription>
            Untuk customer mengecek undangan sebelum aktif. Bisa dibuka dalam status apa pun dan tidak menyimpan RSVP.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm break-all">{previewUrl}</p>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={previewUrl} label="Salin Link Preview" />
            <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center px-2 text-sm underline">
              Buka
            </a>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Halaman kelola customer</CardTitle>
          <CardDescription>
            Customer mengelola tamu, mengirim undangan, dan melihat kehadiran dari link ini, dengan PIN.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {portalUrl && pin ? (
            <>
              <dl className="space-y-3 text-sm">
                <div className="space-y-0.5">
                  <dt className="text-muted-foreground">Link kelola</dt>
                  <dd className="break-all">{portalUrl}</dd>
                </div>
                <div className="space-y-0.5">
                  <dt className="text-muted-foreground">PIN</dt>
                  <dd className="flex items-center gap-3">
                    <span className="font-mono text-lg tracking-widest" aria-label={showPin ? `PIN ${pin}` : "PIN disembunyikan"}>
                      {showPin ? pin : "••••••"}
                    </span>
                    <Button variant="ghost" className="h-7 px-2" onClick={() => setShowPin(!showPin)}>
                      {showPin ? "Sembunyikan" : "Tampilkan"}
                    </Button>
                  </dd>
                </div>
              </dl>
              <CopyButton
                text={buildCustomerAccessMessage({ title: invitation.title, publicUrl, portalUrl, pin })}
                label="Salin pesan untuk customer"
                variant="default"
              />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Link kelola dan PIN dibuat otomatis saat undangan pertama kali diaktifkan.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
