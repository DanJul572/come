"use client";

import { RSVP_ATTENDANCES, RSVP_ATTENDANCE_LABELS } from "@come/shared";
import { RsvpHoneypot, useRsvpForm, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

export function Rsvp({ data, ctx }: SectionProps<"pernikahan", "rsvp">) {
  const form = useRsvpForm(ctx);

  return (
    <section className="tpl-section">
      <SectionHeading title="Kehadiran" label="Mohon Konfirmasi" />
      {data.teksPengantar ? <p className="mx-auto mb-8 max-w-sm text-(--tpl-muted)">{data.teksPengantar}</p> : null}

      {form.closed ? (
        <p className="tpl-card italic">Konfirmasi kehadiran sudah ditutup</p>
      ) : form.status === "success" ? (
        <div className="tpl-card" role="status">
          <p className="tpl-display text-[2rem] text-(--tpl-rose-deep)">Terima Kasih</p>
          <p className="mt-2 text-(--tpl-muted)">Konfirmasi Anda sudah kami terima.</p>
          {form.canEdit ? (
            <button type="button" className="tpl-button mt-6" onClick={form.reset}>
              Ubah Jawaban
            </button>
          ) : (
            <p className="mt-2 text-sm text-(--tpl-muted)">{form.editHint}</p>
          )}
        </div>
      ) : (
        <form
          className="relative space-y-6 border-t-2 border-(--tpl-rose) bg-(--tpl-white) px-5 pt-7 pb-6 text-left shadow-[0_0_0_1px_var(--tpl-line)]"
          onSubmit={form.submit}
          noValidate
        >
          <RsvpHoneypot {...form.honeypot} />
          <div>
            <label htmlFor="rsvp-name" className="tpl-label mb-2 block">
              Nama
            </label>
            <input
              id="rsvp-name"
              className="tpl-input"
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
            <legend className="tpl-label mb-2">Kehadiran</legend>
            <div className="space-y-2">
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
              <label htmlFor="rsvp-pax" className="tpl-label mb-2 block">
                Jumlah orang
              </label>
              <select
                id="rsvp-pax"
                className="tpl-input"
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
