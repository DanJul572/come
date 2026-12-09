import { RSVP_HONEYPOT_FIELD } from "@come/shared";

interface RsvpHoneypotProps {
  value: string;
  onChange: (value: string) => void;
}

/**
 * Spam trap of the RSVP form (docs/features/09-rsvp.md rule 7). Every template puts it
 * inside its <form>. People never see or reach it (off screen, no tab stop, hidden from
 * screen readers, no autofill); simple bots fill every field, and the API then answers
 * "success" without saving.
 */
export function RsvpHoneypot({ value, onChange }: RsvpHoneypotProps) {
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
      <label htmlFor="rsvp-website">Website</label>
      <input
        id="rsvp-website"
        name={RSVP_HONEYPOT_FIELD}
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
