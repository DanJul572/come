"use client";

import type { WishesState } from "../hooks/useWishes";
import "./wishes.css";
import { RsvpHoneypot } from "./RsvpHoneypot";

/** The template's own classes, the same ones its RSVP form uses. */
export interface WishFormClasses {
  /** The <form>, e.g. "tpl-card relative space-y-9 px-6 py-10". */
  form: string;
  label: string;
  /** Name input and textarea, e.g. "tpl-input mt-3". */
  input: string;
  /** The text that replaces the form when wishes are closed. */
  closed: string;
}

interface WishFormProps {
  wishes: WishesState;
  classes: WishFormClasses;
}

/**
 * The wish form (docs/features/17-ucapan.md rule 4): name, wish with its "n/500" counter,
 * and the button. Shared by every template so the fields, errors and accessibility are the
 * same everywhere; the template passes the classes of its own RSVP form, so it looks like
 * that form. After a wish is sent the form stays, with a thank-you line under the button.
 */
export function WishForm({ wishes, classes }: WishFormProps) {
  if (wishes.closed) return <p className={classes.closed}>{wishes.closedMessage}</p>;

  const { values, errors } = wishes;
  return (
    <form className={`tpl-wish-form ${classes.form}`} onSubmit={wishes.submit} noValidate>
      <RsvpHoneypot {...wishes.honeypot} />
      <div>
        <label htmlFor="wish-name" className={classes.label}>
          Nama
        </label>
        <input
          id="wish-name"
          className={classes.input}
          value={values.name}
          readOnly={wishes.nameLocked}
          maxLength={100}
          autoComplete="name"
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "wish-name-error" : undefined}
          onChange={(event) => wishes.setField("name", event.target.value)}
        />
        {errors.name ? (
          <p id="wish-name-error" className="tpl-error">
            {errors.name}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="wish-message" className={classes.label}>
          Ucapan &amp; doa
        </label>
        <textarea
          id="wish-message"
          className={classes.input}
          rows={5}
          value={values.message}
          aria-invalid={!!errors.message || wishes.overLimit}
          aria-describedby={errors.message ? "wish-message-error wish-message-counter" : "wish-message-counter"}
          onChange={(event) => wishes.setField("message", event.target.value)}
        />
        <p id="wish-message-counter" className="tpl-wish-counter" data-over={wishes.overLimit || undefined}>
          {wishes.counter}
        </p>
        {errors.message ? (
          <p id="wish-message-error" className="tpl-error">
            {errors.message}
          </p>
        ) : null}
      </div>

      {errors.form ? (
        <p className="tpl-error" role="alert">
          {errors.form}
        </p>
      ) : null}

      <button type="submit" className="tpl-button tpl-button--solid w-full" disabled={wishes.status === "submitting"}>
        {wishes.status === "submitting" ? "Mengirim…" : wishes.submitLabel}
      </button>
      <p className="tpl-wish-thanks" role="status">
        {wishes.status === "success" ? "Terima kasih atas ucapan dan doanya." : ""}
      </p>
    </form>
  );
}
