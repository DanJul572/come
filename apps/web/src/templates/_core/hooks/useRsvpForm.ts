"use client";

import { RSVP_EDIT_HINT, createRsvpSchema, type RsvpAttendance } from "@come/shared";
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

function initialValues(ctx: ViewContext): RsvpFormValues {
  const previous = ctx.guest.rsvp;
  return {
    name: ctx.guest.name ?? "",
    attendance: previous?.attendance ?? "",
    // TIDAK_HADIR is stored with pax 0; the select still needs a valid choice.
    pax: previous && previous.pax > 0 ? Math.min(previous.pax, ctx.invitation.rsvpMaxPax) : 1,
  };
}

/**
 * State, validation and submission of the RSVP form (docs/features/09-rsvp.md). The
 * template only draws the fields. In demo and preview the form behaves normally but
 * nothing is sent (simulated success, rule 5).
 *
 * - A registered guest (?g=) who answered before gets the form filled in with that
 *   answer and the button "Perbarui Konfirmasi" (rules 2 and 8).
 * - Only a registered guest can change the answer after sending (`canEdit`); a free link
 *   would add a second entry, so the template shows `editHint` instead (rule 2).
 * - `honeypot` goes to <RsvpHoneypot> inside the form (rule 7).
 */
export function useRsvpForm(ctx: ViewContext) {
  const maxPax = ctx.invitation.rsvpMaxPax;
  const schema = useMemo(() => createRsvpSchema(maxPax), [maxPax]);

  const [values, setValues] = useState<RsvpFormValues>(() => initialValues(ctx));
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<Partial<Record<RsvpField | "form", string>>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [closed, setClosed] = useState(!ctx.invitation.rsvpOpen);
  const [answered, setAnswered] = useState(ctx.guest.rsvp !== null);
  const canEdit = ctx.guest.registered;

  function setField<K extends keyof RsvpFormValues>(field: K, value: RsvpFormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (status === "submitting" || closed) return;

    const parsed = schema.safeParse({
      ...values,
      guestCode: ctx.guest.code ?? undefined,
      website: website || undefined,
    });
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
      setAnswered(true);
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
    /** Text of the submit button. */
    submitLabel: canEdit && answered ? "Perbarui Konfirmasi" : "Kirim Konfirmasi",
    /** true = show "Ubah Jawaban" after a success (registered guests only, rule 2). */
    canEdit,
    /** Shown after a success when canEdit is false. */
    editHint: canEdit ? null : RSVP_EDIT_HINT,
    /** Props for <RsvpHoneypot> (rule 7). */
    honeypot: { value: website, onChange: setWebsite },
    submit,
    /** Back to the form after a success, with the answer just sent, to change it. */
    reset: () => setStatus("idle"),
  };
}
