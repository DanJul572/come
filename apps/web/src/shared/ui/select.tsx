import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/utils";

/** Native <select> with the same look as Input (works with keyboards and phones as is). */
export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none",
        "focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
        className,
      )}
      {...props}
    />
  );
}
