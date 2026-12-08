import type { ValidationMode } from "../categories/types";

/** Status STORED in invitations.status (docs/02-model-data.md §2.5). */
export const INVITATION_STATUSES = ["DRAFT", "ACTIVE", "INACTIVE"] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

/**
 * Status the admin sees, computed from the stored status and ends_at. Never stored:
 * an invitation becomes BERAKHIR by itself when ends_at passes, and AKTIF again when
 * ends_at is moved to the future (docs/features/04-undangan.md rule 14).
 */
export const EFFECTIVE_STATUSES = ["DRAF", "AKTIF", "NONAKTIF", "BERAKHIR"] as const;
export type EffectiveStatus = (typeof EFFECTIVE_STATUSES)[number];

export const EFFECTIVE_STATUS_LABELS: Record<EffectiveStatus, string> = {
  DRAF: "Draf",
  AKTIF: "Aktif",
  NONAKTIF: "Nonaktif",
  BERAKHIR: "Berakhir",
};

export interface StatusSource {
  status: InvitationStatus;
  endsAt: Date | string | null;
}

/** docs/02-model-data.md §2.5 "Status efektif". An ACTIVE invitation always has ends_at. */
export function getEffectiveStatus({ status, endsAt }: StatusSource, now: Date = new Date()): EffectiveStatus {
  if (status === "DRAFT") return "DRAF";
  if (status === "INACTIVE") return "NONAKTIF";
  if (endsAt !== null && now.getTime() > new Date(endsAt).getTime()) return "BERAKHIR";
  return "AKTIF";
}

/**
 * Validation used when content is SAVED (rule 8): full while the invitation is live
 * or can become live again by itself (AKTIF, BERAKHIR), draft otherwise. NONAKTIF is
 * fully validated again on reactivation.
 */
export function getContentValidationMode(status: EffectiveStatus): ValidationMode {
  return status === "AKTIF" || status === "BERAKHIR" ? "full" : "draft";
}
