interface TickerProps {
  /** The phrases, joined by a small diamond; repeated so the band never runs empty. */
  items: string[];
  className?: string;
}

/**
 * A running text band like the LED board in a TransJakarta bus. The text is drawn twice
 * and the track slides by half its width, so the loop has no visible seam. Screen readers
 * read the phrases once; the moving copy is hidden from them.
 */
export function Ticker({ items, className = "" }: TickerProps) {
  const line = items.filter(Boolean).join("  ◆  ");
  return (
    <div className={`tpl-ticker ${className}`}>
      <p className="sr-only">{line}</p>
      <div className="tpl-ticker-track" aria-hidden="true">
        {[0, 1].map((copy) => (
          <span key={copy} className="tpl-ticker-text">
            {line}
            {"  ◆  "}
          </span>
        ))}
      </div>
    </div>
  );
}
