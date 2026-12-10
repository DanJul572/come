import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/utils";

/** Native <select> with the same look as Input (works with keyboards and phones as is). */
export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        // Phones: 44 px tall and 16 px text, like Input.
        "h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-xs outline-none sm:h-9 sm:text-sm",
        "focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
        className,
      )}
      {...props}
    />
  );
}
