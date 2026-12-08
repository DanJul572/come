import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/utils";

const variants = {
  error: "border-destructive/40 bg-destructive/5 text-destructive",
  success: "border-green-600/30 bg-green-50 text-green-800",
  warning: "border-amber-500/40 bg-amber-50 text-amber-900",
} as const;

type AlertProps = ComponentProps<"div"> & { variant: keyof typeof variants };

/** role="alert" makes screen readers announce the message as soon as it appears. */
export function Alert({ className, variant, ...props }: AlertProps) {
  return <div role="alert" className={cn("rounded-md border px-3 py-2 text-sm", variants[variant], className)} {...props} />;
}
