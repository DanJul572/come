"use client";

import {
  PORTAL_FORGOT_PIN_MESSAGE,
  PORTAL_PIN_LENGTH,
  PORTAL_SESSION_ENDED_MESSAGE,
  PORTAL_TITLE,
  type PortalLoginErrorMeta,
} from "@come/shared";
import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { isApiError } from "@/shared/lib/http";
import { cn } from "@/shared/lib/utils";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { usePortalLogin } from "../queries/usePortal";
import { PortalCard } from "./PortalCard";

const EMPTY = Array.from({ length: PORTAL_PIN_LENGTH }, () => "");
const DIGITS_ONLY = /\D/g;

function lockMessage(lockedUntil: Date): string {
  const time = lockedUntil.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  return `Terlalu banyak percobaan. Coba lagi pukul ${time}.`;
}

/**
 * The PIN form (docs/features/11-portal-customer.md §8): six boxes with the number
 * keyboard, moving on by itself, pasting or auto-filling all six at once, and sending as
 * soon as the sixth digit is in. Nothing about the invitation is shown before the PIN.
 */
export function PinForm({ token, sessionEnded }: { token: string; sessionEnded: boolean }) {
  const login = usePortalLogin(token);
  const [digits, setDigits] = useState<string[]>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [lockedUntil, setLockedUntil] = useState<Date | null>(null);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const locked = lockedUntil !== null;

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  // The boxes open again by themselves when the lock runs out.
  useEffect(() => {
    if (!lockedUntil) return;
    const timer = window.setTimeout(
      () => {
        setLockedUntil(null);
        setError(null);
        requestAnimationFrame(() => inputs.current[0]?.focus());
      },
      Math.max(0, lockedUntil.getTime() - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [lockedUntil]);

  function submit(pin: string) {
    if (pin.length !== PORTAL_PIN_LENGTH || login.isPending) return;
    setError(null);
    login.mutate(pin, {
      onError: (failure) => {
        setDigits(EMPTY);
        const meta = (isApiError(failure) ? failure.meta : {}) as PortalLoginErrorMeta;
        if (isApiError(failure) && failure.code === "LOCKED" && meta.lockedUntil) {
          const until = new Date(meta.lockedUntil);
          setLockedUntil(until);
          setError(lockMessage(until));
          return;
        }
        setError(failure.message);
        requestAnimationFrame(() => inputs.current[0]?.focus());
      },
    });
  }

  /** Puts digits in from box `start` on (typing, pasting, or an SMS-style auto-fill). */
  function fill(start: number, raw: string) {
    const incoming = raw.replace(DIGITS_ONLY, "").slice(0, PORTAL_PIN_LENGTH - start).split("");
    if (incoming.length === 0) return;
    const next = [...digits];
    incoming.forEach((digit, offset) => {
      next[start + offset] = digit;
    });
    setDigits(next);
    setError(null);
    const pin = next.join("");
    if (pin.length === PORTAL_PIN_LENGTH && !next.includes("")) {
      inputs.current[PORTAL_PIN_LENGTH - 1]?.blur();
      submit(pin);
    } else {
      inputs.current[Math.min(start + incoming.length, PORTAL_PIN_LENGTH - 1)]?.focus();
    }
  }

  function onKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      const next = [...digits];
      next[index - 1] = "";
      setDigits(next);
      inputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      inputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < PORTAL_PIN_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
  }

  function onPaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    fill(index, event.clipboardData.getData("text"));
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    submit(digits.join(""));
  }

  const complete = !digits.includes("");

  return (
    <PortalCard title={PORTAL_TITLE} description={`Masukkan PIN ${PORTAL_PIN_LENGTH} digit dari admin atau dari halaman pesanan Anda.`}>
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {sessionEnded && !error ? <Alert variant="warning">{PORTAL_SESSION_ENDED_MESSAGE}</Alert> : null}
        <fieldset disabled={locked || login.isPending} className="space-y-2">
          <legend className="sr-only">PIN</legend>
          <div className="mx-auto grid max-w-80 grid-cols-6 gap-2">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(element) => {
                  inputs.current[index] = element;
                }}
                value={digit}
                onChange={(event) => {
                  const value = event.target.value;
                  if (value === "") {
                    const next = [...digits];
                    next[index] = "";
                    setDigits(next);
                  } else {
                    // One more digit typed into a full box: keep the new one. Longer values are
                    // a paste or an auto-fill of the whole PIN.
                    fill(index, value.length === 2 && digit ? value.replace(digit, "") || digit : value);
                  }
                }}
                onKeyDown={(event) => onKeyDown(index, event)}
                onPaste={(event) => onPaste(index, event)}
                onFocus={(event) => event.target.select()}
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                aria-label={`Digit ${index + 1} dari ${PORTAL_PIN_LENGTH}`}
                aria-invalid={!!error}
                className={cn(
                  "h-14 w-full min-w-0 rounded-lg border border-input bg-background text-center font-mono text-2xl shadow-xs outline-none",
                  "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                  "aria-invalid:border-destructive",
                )}
              />
            ))}
          </div>
        </fieldset>

        {error ? (
          <p role="alert" className="text-center text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <Button type="submit" className="h-11 w-full text-base" disabled={!complete || locked || login.isPending}>
          {login.isPending ? "Memeriksa…" : "Masuk"}
        </Button>
        <p className="text-center text-sm text-muted-foreground">{PORTAL_FORGOT_PIN_MESSAGE}</p>
      </form>
    </PortalCard>
  );
}
