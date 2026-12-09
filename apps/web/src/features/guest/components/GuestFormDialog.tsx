"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  GUEST_NAME_MAX_LENGTH,
  GUEST_SENT_RESET_NOTICE,
  guestInputSchema,
  normalizePhone,
  type GuestData,
  type GuestInput,
  type GuestItem,
} from "@come/shared";
import { useForm, useWatch } from "react-hook-form";
import { applyApiError } from "@/shared/lib/form-errors";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogFooter } from "@/shared/ui/dialog";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import type { GuestScope } from "../api/guest.api";
import { useCreateGuest, useUpdateGuest } from "../queries/mutations";

interface GuestFormDialogProps {
  scope: GuestScope;
  open: boolean;
  onClose: () => void;
  /** The guest to change; undefined = add a new one. */
  guest?: GuestItem | undefined;
}

/** "Tambah Tamu" / "Ubah Tamu": name and WhatsApp number (docs/features/08-tamu.md §4.1). */
export function GuestFormDialog({ scope, open, onClose, guest }: GuestFormDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} title={guest ? "Ubah Tamu" : "Tambah Tamu"}>
      {/* Mounted only while open: a fresh form every time. */}
      <GuestForm scope={scope} guest={guest} onDone={onClose} />
    </Dialog>
  );
}

function GuestForm({ scope, guest, onDone }: { scope: GuestScope; guest: GuestItem | undefined; onDone: () => void }) {
  const create = useCreateGuest(scope);
  const update = useUpdateGuest(scope, guest?.id ?? "");
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<GuestInput, unknown, GuestData>({
    resolver: zodResolver(guestInputSchema),
    defaultValues: { name: guest?.name ?? "", phone: guest?.phoneDisplay ?? "" },
  });
  const phone = useWatch({ control, name: "phone" });
  const normalized = normalizePhone(phone.trim());
  // Rule 7: a new number means the invitation was sent to the old one.
  const sentWillReset = !!guest?.sentAt && normalized !== null && normalized !== guest.phone;

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (guest) await update.mutateAsync(values);
      else await create.mutateAsync(values);
      onDone();
    } catch (error) {
      applyApiError(error, setError, ["name", "phone"]);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {errors.root?.server ? <Alert variant="error">{errors.root.server.message}</Alert> : null}

      <FormField id="guest-name" label="Nama" error={errors.name?.message}>
        <Input
          id="guest-name"
          autoComplete="off"
          maxLength={GUEST_NAME_MAX_LENGTH}
          placeholder="Contoh: Bapak Ahmad Fauzi"
          aria-invalid={!!errors.name}
          aria-describedby="guest-name-error"
          {...register("name")}
        />
      </FormField>

      <FormField id="guest-phone" label="Nomor WhatsApp" error={errors.phone?.message}>
        <Input
          id="guest-phone"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          placeholder="0812-3456-7890"
          aria-invalid={!!errors.phone}
          aria-describedby="guest-phone-error guest-phone-hint"
          {...register("phone")}
        />
        <p id="guest-phone-hint" className="text-sm text-muted-foreground">
          Boleh diawali 0, +62, atau 8. Nomor luar negeri diawali + dan kode negara.
        </p>
      </FormField>

      {sentWillReset ? <Alert variant="warning">{GUEST_SENT_RESET_NOTICE}</Alert> : null}

      <DialogFooter>
        <Button variant="outline" onClick={onDone} disabled={isSubmitting}>
          Batal
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Menyimpan…" : "Simpan"}
        </Button>
      </DialogFooter>
    </form>
  );
}
