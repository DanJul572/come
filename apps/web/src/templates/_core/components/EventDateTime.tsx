import { formatLongDate } from "@come/shared";
import { formatEventTime, type EventTimeFields } from "../lib/event-time";

interface EventDateTimeProps {
  event: EventTimeFields;
  className?: string;
  dateClassName?: string;
  timeClassName?: string;
}

/** "Sabtu, 12 Juni 2027" and "08.00 – 10.00 WIB" on two lines. Unstyled. */
export function EventDateTime({ event, className, dateClassName, timeClassName }: EventDateTimeProps) {
  const time = formatEventTime(event);
  return (
    <div className={className}>
      {event.tanggal ? (
        <p className={dateClassName}>
          <time dateTime={event.tanggal}>{formatLongDate(event.tanggal)}</time>
        </p>
      ) : null}
      {time ? <p className={timeClassName}>{time}</p> : null}
    </div>
  );
}
