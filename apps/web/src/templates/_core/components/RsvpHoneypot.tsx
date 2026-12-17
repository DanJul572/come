import { RSVP_HONEYPOT_FIELD } from "@come/shared";

interface RsvpHoneypotProps {
  value: string;
  onChange: (value: string) => void;
  /** Unique per page: the RSVP and the wish form each have one (fitur 17 rule 10). */
  id?: string;
}

/**
 * Spam trap of the RSVP and wish forms (docs/features/09-rsvp.md rule 7, 17-ucapan.md
 * rule 10). Every template puts it inside its <form>. People never see or reach it (off
 * screen, no tab stop, hidden from screen readers, no autofill); simple bots fill every
 * field, and the API then answers "success" without saving.
 */
export function RsvpHoneypot({ value, onChange, id = "rsvp-website" }: RsvpHoneypotProps) {
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
      <label htmlFor={id}>Website</label>
      <input
        id={id}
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
