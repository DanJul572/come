"use client";

import { RSVP_ATTENDANCES, RSVP_ATTENDANCE_LABELS } from "@come/shared";
import { RsvpHoneypot, useRsvpForm, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

export function Rsvp({ data, ctx }: SectionProps<"pernikahan", "rsvp">) {
  const form = useRsvpForm(ctx);

  return (
    <section className="tpl-section">
      <SectionHeading eyebrow="Konfirmasi Kehadiran" title="RSVP" />
      {data.teksPengantar ? <p className="mx-auto mb-8 max-w-sm text-(--tpl-muted)">{data.teksPengantar}</p> : null}

      {form.closed ? (
        <p className="tpl-card italic">Konfirmasi kehadiran sudah ditutup</p>
      ) : form.status === "success" ? (
        <div className="tpl-card" role="status">
          <p className="tpl-script text-4xl">Terima kasih</p>
          <p className="mt-2 text-(--tpl-muted)">Terima kasih atas konfirmasinya.</p>
          {form.canEdit ? (
            <button type="button" className="tpl-button mt-6" onClick={form.reset}>
              Ubah Jawaban
            </button>
          ) : (
            <p className="mt-2 text-sm text-(--tpl-muted)">{form.editHint}</p>
          )}
        </div>
      ) : (
        <form className="tpl-card relative space-y-5 text-left" onSubmit={form.submit} noValidate>
          <RsvpHoneypot {...form.honeypot} />
          <div>
            <label htmlFor="rsvp-name" className="mb-1.5 block text-sm font-semibold">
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
            <legend className="mb-1.5 text-sm font-semibold">Kehadiran</legend>
            <div className="grid grid-cols-3 gap-2">
              {RSVP_ATTENDANCES.map((attendance) => {
                const selected = form.values.attendance === attendance;
                return (
                  <label
                    key={attendance}
                    className={`tpl-button cursor-pointer px-1 text-[0.6875rem] tracking-[0.05em] whitespace-nowrap ${selected ? "tpl-button--solid" : ""}`}
                  >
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
              <label htmlFor="rsvp-pax" className="mb-1.5 block text-sm font-semibold">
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
