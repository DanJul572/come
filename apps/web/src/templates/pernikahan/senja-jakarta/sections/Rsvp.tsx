"use client";

import { RSVP_ATTENDANCE_LABELS, type RsvpAttendance } from "@come/shared";
import { RsvpHoneypot, useRsvpForm, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

/** The choices in the order of a traffic light, top to bottom: green, amber, red. */
const LIGHTS: readonly RsvpAttendance[] = ["HADIR", "RAGU", "TIDAK_HADIR"];

export function Rsvp({ data, ctx }: SectionProps<"pernikahan", "rsvp">) {
  const form = useRsvpForm(ctx);

  return (
    <section className="tpl-section tpl-section--trim">
      <SectionHeading label="Konfirmasi kehadiran" title="RSVP" />
      {data.teksPengantar ? <p className="mb-10 max-w-sm text-(--tpl-muted)">{data.teksPengantar}</p> : null}

      {form.closed ? (
        <p className="tpl-display text-2xl font-bold uppercase">Konfirmasi kehadiran sudah ditutup</p>
      ) : form.status === "success" ? (
        <div role="status">
          <p className="tpl-display text-[2.5rem] leading-none font-extrabold uppercase">Sampai Ketemu!</p>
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
        <form className="relative space-y-9" onSubmit={form.submit} noValidate>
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
            <legend className="tpl-label mb-4">Kehadiran</legend>
            {/* A traffic light: green to come, amber for maybe, red for not coming. */}
            <div className="grid gap-2">
              {LIGHTS.map((attendance) => {
                const selected = form.values.attendance === attendance;
                return (
                  <label
                    key={attendance}
                    className={`tpl-choice tpl-choice--${attendance.toLowerCase()} ${selected ? "tpl-choice--selected" : ""}`}
                  >
                    <span className="tpl-lamp" aria-hidden="true" />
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
