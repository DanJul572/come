import { getGuestDisplayName } from "../lib/view";
import type { ViewContext } from "../types";

interface GuestGreetingProps {
  ctx: ViewContext;
  label?: string;
  className?: string;
  labelClassName?: string;
  nameClassName?: string;
}

/** "Kepada Yth. <nama tamu>". Unstyled: the template passes its classes. */
export function GuestGreeting({ ctx, label = "Kepada Yth.", className, labelClassName, nameClassName }: GuestGreetingProps) {
  return (
    <div className={className}>
      <p className={labelClassName}>{label}</p>
      <p className={nameClassName}>{getGuestDisplayName(ctx)}</p>
    </div>
  );
}
