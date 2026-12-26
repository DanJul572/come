"use client";

import { RSVP_ATTENDANCES, RSVP_ATTENDANCE_LABELS } from "@come/shared";
import { RsvpHoneypot, useRsvpForm, type SectionProps } from "@/templates/_core";

/** On the sky: title and form at the left, the three answers as circles. */
export function Rsvp({ data, ctx }: SectionProps<"pernikahan", "rsvp">) {
  const form = useRsvpForm(ctx);

  return (
    <section className="tpl-section tpl-on-sky">
      <h2 className="tpl-display tpl-title">Konfirmasi Kehadiran</h2>
      {data.teksPengantar ? <p className="mt-4 max-w-72 text-(--tpl-muted)">{data.teksPengantar}</p> : null}

      {form.closed ? (
        <p className="tpl-display mt-10 text-2xl">Konfirmasi kehadiran sudah ditutup</p>
      ) : form.status === "success" ? (
        <div role="status" className="mt-10">
          <p className="tpl-display text-[2rem]">Terima kasih</p>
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
        <form className="relative mt-12 space-y-10" onSubmit={form.submit} noValidate>
          <RsvpHoneypot {...form.honeypot} />
          <div>
            <label htmlFor="rsvp-name" className="tpl-label block">
              Nama
            </label>
            <input
              id="rsvp-name"
              className="tpl-input mt-1"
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
            <legend className="tpl-label mb-3">Kehadiran</legend>
            <div className="grid grid-cols-3 gap-3">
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
                className="tpl-input mt-1"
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
