"use client";

import { Ellipsis, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import { buttonClassName, type ButtonVariant } from "./button";

export interface DropdownMenuItem {
  label: string;
  /** Optional icon in front of the label, e.g. Pencil for "Ubah". */
  icon?: LucideIcon;
  onSelect: () => void;
  destructive?: boolean;
  disabled?: boolean;
}

interface DropdownMenuProps {
  /** Accessible name of the trigger, e.g. "Aksi lain untuk Pak Ahmad". */
  label: string;
  items: DropdownMenuItem[];
  triggerClassName?: string;
  /** What the trigger shows; a "⋯" icon by default. */
  trigger?: ReactNode;
  triggerVariant?: ButtonVariant;
}

const GAP = 4;
const EDGE = 8;

/**
 * "⋯" menu on the native Popover API: the menu sits in the top layer, so a table that
 * scrolls sideways cannot clip it, and the browser closes it on Escape or a click
 * outside. popoverTarget makes the trigger toggle it without extra code. Arrow keys,
 * Home and End move between items; the menu closes when the page scrolls.
 */
export function DropdownMenu({ label, items, triggerClassName, trigger, triggerVariant = "outline" }: DropdownMenuProps) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const close = () => {
      if (menu.matches(":popover-open")) menu.hidePopover();
    };
    const onToggle = (event: Event) => {
      const open = (event as ToggleEvent).newState === "open";
      triggerRef.current?.setAttribute("aria-expanded", String(open));
      if (open) {
        place(triggerRef.current, menu);
        enabledItems(menu)[0]?.focus();
        window.addEventListener("scroll", close, true);
        window.addEventListener("resize", close);
      } else {
        window.removeEventListener("scroll", close, true);
        window.removeEventListener("resize", close);
        // Escape leaves focus inside the hidden menu (or on <body>): give it back to the trigger.
        const active = document.activeElement;
        if (!active || active === document.body || menu.contains(active)) triggerRef.current?.focus();
      }
    };
    menu.addEventListener("toggle", onToggle);
    return () => {
      menu.removeEventListener("toggle", onToggle);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const list = enabledItems(event.currentTarget);
    const index = list.indexOf(document.activeElement as HTMLButtonElement);
    const move: Record<string, number> = {
      ArrowDown: (index + 1) % list.length,
      ArrowUp: (index - 1 + list.length) % list.length,
      Home: 0,
      End: list.length - 1,
    };
    if (event.key in move) {
      event.preventDefault();
      list[move[event.key]!]?.focus();
    } else if (event.key === "Tab") {
      event.currentTarget.hidePopover();
    }
  }

  function select(item: DropdownMenuItem) {
    triggerRef.current?.focus();
    menuRef.current?.hidePopover();
    item.onSelect();
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        popoverTarget={id}
        aria-haspopup="menu"
        aria-expanded="false"
        aria-label={label}
        title={label}
        className={buttonClassName({ variant: triggerVariant, className: cn("h-8 px-2.5", triggerClassName) })}
      >
        {trigger ?? <Ellipsis className="size-4" />}
      </button>
      <div
        ref={menuRef}
        id={id}
        popover="auto"
        role="menu"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="m-0 min-w-48 rounded-md border bg-background p-1 text-sm text-foreground shadow-md"
      >
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            disabled={item.disabled}
            onClick={() => select(item)}
            className={cn(
              // 44 px rows on phones, for thumbs.
              "flex w-full items-center gap-2 rounded-sm px-3 py-3 text-left text-base outline-none hover:bg-muted focus-visible:bg-muted sm:py-2 sm:text-sm",
              "disabled:pointer-events-none disabled:opacity-50",
              item.destructive && "text-destructive",
            )}
          >
            {item.icon ? <item.icon className="size-4 shrink-0" /> : null}
            {item.label}
          </button>
        ))}
      </div>
    </>
  );
}

function enabledItems(menu: HTMLElement): HTMLButtonElement[] {
  return [...menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')];
}

/** Below the trigger, right edges aligned; above it when there is no room below. */
function place(trigger: HTMLElement | null, menu: HTMLElement) {
  if (!trigger) return;
  const anchor = trigger.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = menu;
  let top = anchor.bottom + GAP;
  if (top + height > window.innerHeight - EDGE && anchor.top - height - GAP > EDGE) top = anchor.top - height - GAP;
  const left = Math.max(EDGE, Math.min(anchor.right - width, window.innerWidth - width - EDGE));
  menu.style.position = "fixed";
  menu.style.inset = "auto";
  menu.style.top = `${top}px`;
  menu.style.left = `${left}px`;
}
