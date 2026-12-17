"use client";

import {
  WISH_CLOSED_MESSAGE,
  WISH_MESSAGE_MAX,
  createWishSchema,
  normalizeWishMessage,
  type PublicWish,
  type PublicWishPage,
  type WishSubmitResult,
} from "@come/shared";
import { useCallback, useRef, useState, type FormEvent } from "react";
import { ApiError, apiRequest } from "@/shared/lib/http";
import type { ViewContext } from "../types";

type WishField = "name" | "message";

/** Simulated network time in demo/preview, so the button shows its loading state. */
const SIMULATED_DELAY_MS = 600;

/**
 * Adds `incoming` after `current`, skipping wishes already in the list (rule 16: a wish
 * the guest just sent may come again in a later page).
 */
export function appendWishes(current: readonly PublicWish[], incoming: readonly PublicWish[]): PublicWish[] {
  const seen = new Set(current.map((wish) => wish.id));
  return [...current, ...incoming.filter((wish) => !seen.has(wish.id))];
}

/** Puts a sent wish on top; an updated one (same id) moves up instead of showing twice. */
export function prependWish(current: readonly PublicWish[], wish: PublicWish): PublicWish[] {
  return [wish, ...current.filter((item) => item.id !== wish.id)];
}

export interface WishListState {
  items: PublicWish[];
  /** Visible wishes of the invitation (rule 15). */
  total: number;
  /** true while there may be older wishes to load (rule 16). */
  hasMore: boolean;
  loading: boolean;
  /** true = the last page failed: "Gagal memuat." + "Coba lagi". */
  failed: boolean;
  /** Loads the next page; does nothing while one is loading or none is left. */
  loadMore: () => void;
}

/**
 * State, validation and submission of the wish form, and the list of wishes
 * (docs/features/17-ucapan.md §4–§5). The template only draws. In demo and preview the
 * form behaves normally but nothing is sent: the wish is only added on screen (rule 8).
 *
 * - A registered guest (?g=) has one wish: the form is filled with it and the button says
 *   "Perbarui Ucapan" (rule 5). A free link starts empty again after each wish.
 * - A wish the API does not list (hidden, rule 7) is not added to the list.
 * - `honeypot` goes to <RsvpHoneypot id="wish-website"> inside the form (rule 10).
 */
export function useWishes(ctx: ViewContext) {
  const registered = ctx.guest.registered;
  const initial = ctx.wishes;

  const [values, setValues] = useState({ name: ctx.guest.name ?? "", message: ctx.guest.wish?.message ?? "" });
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<Partial<Record<WishField | "form", string>>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [closed, setClosed] = useState(initial ? !initial.open : true);
  // A registered guest with a wish updates it; the count does not grow (rule 5).
  const [hasOwnWish, setHasOwnWish] = useState(registered && ctx.guest.wish !== null);

  const [items, setItems] = useState<PublicWish[]>(() => initial?.items ?? []);
  const [total, setTotal] = useState(initial?.total ?? 0);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const cursor = useRef<string | null>(initial?.nextCursor ?? null);
  const [hasMore, setHasMore] = useState(cursor.current !== null && initial?.pagePath != null);
  // One request at a time (rule 16), also between two renders.
  const busy = useRef(false);

  const pagePath = initial?.pagePath ?? null;
  const loadMore = useCallback(() => {
    const next = cursor.current;
    if (busy.current || !next || !pagePath) return;
    busy.current = true;
    setLoading(true);
    setFailed(false);
    apiRequest<PublicWishPage>(`${pagePath}?cursor=${encodeURIComponent(next)}`)
      .then((page) => {
        cursor.current = page.nextCursor;
        setHasMore(page.nextCursor !== null);
        setItems((current) => appendWishes(current, page.items));
      })
      .catch(() => setFailed(true))
      .finally(() => {
        busy.current = false;
        setLoading(false);
      });
  }, [pagePath]);

  function setField(field: WishField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
    if (status === "success") setStatus("idle");
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (status === "submitting" || closed) return;

    const parsed = createWishSchema.safeParse({
      ...values,
      guestCode: ctx.guest.code ?? undefined,
      website: website || undefined,
    });
    if (!parsed.success) {
      const fieldErrors: Partial<Record<WishField, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as WishField;
        fieldErrors[field] ??= issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setStatus("submitting");
    try {
      let result: WishSubmitResult;
      if (ctx.mode === "public" && ctx.invitation.slug) {
        result = await apiRequest<WishSubmitResult>(
          `/public/invitations/${encodeURIComponent(ctx.invitation.slug)}/wishes`,
          { method: "POST", body: parsed.data },
        );
      } else {
        await new Promise((resolve) => setTimeout(resolve, SIMULATED_DELAY_MS));
        const { name, message } = parsed.data;
        result = { wish: { id: `local-${Date.now()}`, name, message, sentAt: new Date().toISOString() }, listed: true };
      }

      if (result.listed) {
        setItems((current) => prependWish(current, result.wish));
        if (!hasOwnWish) setTotal((count) => count + 1);
      }
      if (registered) {
        setHasOwnWish(true);
        setValues((current) => ({ ...current, message: result.wish.message }));
      } else {
        setValues((current) => ({ ...current, message: "" }));
      }
      setStatus("success");
    } catch (error) {
      setStatus("idle");
      if (error instanceof ApiError && error.status === 403) {
        setClosed(true);
      } else if (error instanceof ApiError && error.details.length > 0) {
        setErrors(Object.fromEntries(error.details.map((detail) => [detail.path, detail.message])));
      } else {
        setErrors({ form: error instanceof ApiError ? error.message : "Gagal mengirim. Silakan coba lagi." });
      }
    }
  }

  const list: WishListState = { items, total, hasMore, loading, failed, loadMore };

  return {
    values,
    setField,
    errors,
    status,
    /** true = show WISH_CLOSED_MESSAGE instead of the form; the list stays (rule 6). */
    closed,
    closedMessage: WISH_CLOSED_MESSAGE,
    /** Registered guests (link ?g=) cannot change their name. */
    nameLocked: registered,
    /** "n/500", counted the way the API counts (after tidying, rule 4). */
    counter: `${normalizeWishMessage(values.message).length}/${WISH_MESSAGE_MAX}`,
    overLimit: normalizeWishMessage(values.message).length > WISH_MESSAGE_MAX,
    submitLabel: registered && hasOwnWish ? "Perbarui Ucapan" : "Kirim Ucapan",
    /** Props for <RsvpHoneypot> (rule 10). */
    honeypot: { id: "wish-website", value: website, onChange: setWebsite },
    submit,
    list,
  };
}

export type WishesState = ReturnType<typeof useWishes>;
