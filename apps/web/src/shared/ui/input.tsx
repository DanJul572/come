import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/utils";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        // Phones: 44 px tall and 16 px text, so iOS does not zoom in when the field is tapped.
        "h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-xs outline-none sm:h-9 sm:text-sm",
        "focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
        className,
      )}
      {...props}
    />
  );
}
