"use client";

import { RSVP_ATTENDANCES, RSVP_ATTENDANCE_LABELS } from "@come/shared";
import { RsvpHoneypot, useRsvpForm, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

export function Rsvp({ data, ctx }: SectionProps<"pernikahan", "rsvp">) {
  const form = useRsvpForm(ctx);

  return (
    <section className="tpl-section">
      <SectionHeading label="Konfirmasi Kehadiran" title="RSVP" />
      {data.teksPengantar ? <p className="mx-auto mb-12 max-w-xs text-(--tpl-muted)">{data.teksPengantar}</p> : null}

      {form.closed ? (
        <p className="tpl-display text-xl italic">Konfirmasi kehadiran sudah ditutup</p>
      ) : form.status === "success" ? (
        <div role="status">
          <p className="tpl-display text-3xl italic">Terima kasih</p>
          <p className="mt-3 text-(--tpl-muted)">Terima kasih atas konfirmasinya.</p>
          {form.canEdit ? (
            <button type="button" className="tpl-button mt-8" onClick={form.reset}>
              Ubah Jawaban
            </button>
          ) : (
            <p className="mt-2 text-sm text-(--tpl-muted)">{form.editHint}</p>
          )}
        </div>
      ) : (
        <form className="tpl-card relative space-y-9 px-6 py-10" onSubmit={form.submit} noValidate>
          <RsvpHoneypot {...form.honeypot} />
          <div>
            <label htmlFor="rsvp-name" className="tpl-label block">
              Nama
            </label>
            <input
              id="rsvp-name"
              className="tpl-input mt-3"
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
            <legend className="tpl-label mx-auto mb-4">Kehadiran</legend>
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
              <label htmlFor="rsvp-pax" className="tpl-label block">
                Jumlah orang
              </label>
              <select
                id="rsvp-pax"
                className="tpl-input mt-3"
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
            {form.status === "submitting" ? "Mengirim…" : form.submitLabel}
          </button>
        </form>
      )}
    </section>
  );
}
