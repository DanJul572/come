import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/utils";

const variants = {
  default: "bg-primary text-primary-foreground hover:bg-primary/90",
  outline: "border bg-background hover:bg-muted",
  ghost: "hover:bg-muted",
} as const;

export type ButtonVariant = keyof typeof variants;

/**
 * Button classes, also for elements that only LOOK like a button, such as a Next.js
 * <Link> that navigates: <Link className={buttonClassName({ variant: "outline" })}>.
 */
export function buttonClassName({ variant = "default", className }: { variant?: ButtonVariant; className?: string } = {}) {
  return cn(
    "inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium whitespace-nowrap transition-colors",
    // Icons inside a button are 16 px unless they set their own size-* class.
    "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    "outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    className,
  );
}

type ButtonProps = ComponentProps<"button"> & { variant?: ButtonVariant };

/** Button in the shadcn/ui style. `type="button"` by default so it never submits a form by accident. */
export function Button({ className, variant = "default", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClassName({ variant, className })} {...props} />;
}
