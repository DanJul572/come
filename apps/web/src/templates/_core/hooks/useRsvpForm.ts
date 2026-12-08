"use client";

import { createRsvpSchema, type RsvpAttendance } from "@come/shared";
import { useMemo, useState, type FormEvent } from "react";
import { ApiError, apiRequest } from "@/shared/lib/http";
import type { ViewContext } from "../types";

type RsvpField = "name" | "attendance" | "pax";

export interface RsvpFormValues {
  name: string;
  /** "" until the guest picks one. */
  attendance: RsvpAttendance | "";
  pax: number;
}

/** Simulated network time in demo/preview, so the button shows its loading state. */
const SIMULATED_DELAY_MS = 600;

/**
 * State, validation and submission of the RSVP form (docs/features/09-rsvp.md). The
 * template only draws the fields. In demo and preview the form behaves normally but
 * nothing is sent (simulated success, fitur 09 §5.4).
 *
 * Not yet in fitur 03: pre-filling the previous answer of a registered guest
 * (GET …/rsvp?g=) and the endpoint itself; both come with fitur 09.
 */
export function useRsvpForm(ctx: ViewContext) {
  const maxPax = ctx.invitation.rsvpMaxPax;
  const schema = useMemo(() => createRsvpSchema(maxPax), [maxPax]);

  const [values, setValues] = useState<RsvpFormValues>({ name: ctx.guest.name ?? "", attendance: "", pax: 1 });
  const [errors, setErrors] = useState<Partial<Record<RsvpField | "form", string>>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [closed, setClosed] = useState(!ctx.invitation.rsvpOpen);

  function setField<K extends keyof RsvpFormValues>(field: K, value: RsvpFormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (status === "submitting" || closed) return;

    const parsed = schema.safeParse({ ...values, guestCode: ctx.guest.code ?? undefined });
    if (!parsed.success) {
      const fieldErrors: Partial<Record<RsvpField, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as RsvpField;
        fieldErrors[field] ??= issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setStatus("submitting");
    try {
      if (ctx.mode === "public" && ctx.invitation.slug) {
        await apiRequest(`/public/invitations/${encodeURIComponent(ctx.invitation.slug)}/rsvp`, {
          method: "POST",
          body: parsed.data,
        });
      } else {
        await new Promise((resolve) => setTimeout(resolve, SIMULATED_DELAY_MS));
      }
      setStatus("success");
    } catch (error) {
      setStatus("idle");
      if (error instanceof ApiError && error.status === 403) {
        setClosed(true);
      } else if (error instanceof ApiError && error.details.length > 0) {
        setErrors(Object.fromEntries(error.details.map((detail) => [detail.path, detail.message])));
      } else {
        setErrors({ form: error instanceof ApiError ? error.message : "Gagal mengirim. Silakan coba lagi." });
      }
    }
  }

  return {
    values,
    setField,
    errors,
    status,
    /** true = show "Konfirmasi kehadiran sudah ditutup" instead of the form. */
    closed,
    /** Registered guests (link ?g=) cannot change their name. */
    nameLocked: ctx.guest.registered,
    /** The number-of-people field only matters for HADIR and RAGU. */
    needsPax: values.attendance !== "TIDAK_HADIR",
    paxOptions: Array.from({ length: maxPax }, (_, index) => index + 1),
    submit,
    /** Back to the form after a success, to change the answer. */
    reset: () => setStatus("idle"),
  };
}
