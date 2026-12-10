"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

interface DialogProps {
  open: boolean;
  /** Called on Escape and on a click outside the panel. */
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Modal dialog on the native <dialog> element: showModal() gives focus trapping,
 * Escape to close, an inert page behind it and correct screen reader semantics
 * without extra code.
 */
export function Dialog({ open, onClose, title, description, children, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      // Escape: let React decide (the parent closes it by changing `open`).
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // A click on the backdrop hits the <dialog> itself, not the panel inside it.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        "m-auto w-[calc(100%-2rem)] max-w-lg rounded-lg border bg-background p-0 text-foreground shadow-lg",
        // Phones: a sheet from the bottom edge, full width, within thumb reach.
        "max-sm:mb-0 max-sm:max-h-[90dvh] max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none max-sm:pb-[env(safe-area-inset-bottom)]",
        "backdrop:bg-black/40",
        className,
      )}
    >
      {open ? (
        <div className="space-y-4 p-6">
          <div className="space-y-1.5">
            <h2 id={titleId} className="text-lg font-semibold">
              {title}
            </h2>
            {description ? (
              <div id={descriptionId} className="text-sm text-muted-foreground">
                {description}
              </div>
            ) : null}
          </div>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}

/**
 * Row of buttons at the bottom of a dialog, primary action last: right on wide screens,
 * at the bottom (nearest the thumb) on phones, every button full width and 44 px tall.
 */
export function DialogFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 pt-2 max-sm:[&>*]:h-11 max-sm:[&>*]:w-full sm:flex-row sm:justify-end">
      {children}
    </div>
  );
}
