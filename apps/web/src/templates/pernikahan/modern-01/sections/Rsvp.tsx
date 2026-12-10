"use client";

import { RSVP_ATTENDANCES, RSVP_ATTENDANCE_LABELS } from "@come/shared";
import { Send } from "lucide-react";
import { RsvpHoneypot, useRsvpForm, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

export function Rsvp({ data, ctx }: SectionProps<"pernikahan", "rsvp">) {
  const form = useRsvpForm(ctx);

  return (
    <section className="tpl-section">
      <SectionHeading label="Konfirmasi Kehadiran" title="RSVP" />
      {data.teksPengantar ? <p className="mb-10 max-w-sm text-(--tpl-muted)">{data.teksPengantar}</p> : null}

      {form.closed ? (
        <p className="tpl-display border-t border-(--tpl-line) pt-6 text-xl italic">
          Konfirmasi kehadiran sudah ditutup
        </p>
      ) : form.status === "success" ? (
        <div className="border-t border-(--tpl-line) pt-8" role="status">
          <p className="tpl-display text-4xl">
            Terima <span className="text-(--tpl-accent) italic">kasih</span>
          </p>
          <p className="mt-3 text-(--tpl-muted)">Terima kasih atas konfirmasinya.</p>
          {form.canEdit ? (
            <button type="button" className="tpl-button mt-6" onClick={form.reset}>
              Ubah Jawaban
            </button>
          ) : (
            <p className="mt-2 text-sm text-(--tpl-muted)">{form.editHint}</p>
          )}
        </div>
      ) : (
        <form className="relative space-y-8" onSubmit={form.submit} noValidate>
          <RsvpHoneypot {...form.honeypot} />
          <div>
            <label htmlFor="rsvp-name" className="tpl-kicker block">
              Nama
            </label>
            <input
              id="rsvp-name"
              className="tpl-input mt-2"
              value={form.values.name}
              readOnly={form.nameLocked}
              maxLength={100}
              autoComplete="name"
              aria-invalid={!!form.errors.name}
              aria-describedby={form.errors.name ? "rsvp-name-error" : undefined}
              onChange={(event) => form.setField("name", event.target.value)}
            />
            {form.errors.name ? (
              <p id="rsvp-name-error" className="tpl-error">
                {form.errors.name}
              </p>
            ) : null}
          </div>

          <fieldset>
            <legend className="tpl-kicker mb-3">Kehadiran</legend>
            <div className="grid grid-cols-3 gap-2">
              {RSVP_ATTENDANCES.map((attendance) => {
                const selected = form.values.attendance === attendance;
                return (
                  <label key={attendance} className={`tpl-choice ${selected ? "tpl-choice--selected" : ""}`}>
                    <input
                      type="radio"
                      name="rsvp-attendance"
                      value={attendance}
                      checked={selected}
                      onChange={() => form.setField("attendance", attendance)}
                      className="sr-only"
                    />
                    {RSVP_ATTENDANCE_LABELS[attendance]}
                  </label>
                );
              })}
            </div>
            {form.errors.attendance ? <p className="tpl-error">{form.errors.attendance}</p> : null}
          </fieldset>

          {form.needsPax ? (
            <div>
              <label htmlFor="rsvp-pax" className="tpl-kicker block">
                Jumlah orang
              </label>
              <select
                id="rsvp-pax"
                className="tpl-input mt-2"
                value={form.values.pax}
                onChange={(event) => form.setField("pax", Number(event.target.value))}
              >
                {form.paxOptions.map((pax) => (
                  <option key={pax} value={pax}>
                    {pax} orang
                  </option>
                ))}
              </select>
              {form.errors.pax ? <p className="tpl-error">{form.errors.pax}</p> : null}
            </div>
          ) : null}

          {form.errors.form ? (
            <p className="tpl-error" role="alert">
              {form.errors.form}
            </p>
          ) : null}

          <button type="submit" className="tpl-button tpl-button--solid w-full" disabled={form.status === "submitting"}>
            {form.status === "submitting" ? (
              "Mengirim…"
            ) : (
              <>
                {form.submitLabel}
                <Send className="size-3.5" strokeWidth={1.5} />
              </>
            )}
          </button>
        </form>
      )}
    </section>
  );
}
