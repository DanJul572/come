import type { Response } from "express";

/**
 * What requirePortal (features/customer-portal) learned about the request: the invitation
 * behind the token in the URL. Lives in shared so the guest, RSVP and WhatsApp features can
 * read it in their portal routes without importing the portal feature.
 */
export interface PortalContext {
  invitationId: string;
  token: string;
  /** When the portal cookie was issued (ms), for the daily renewal (docs/features/11-portal-customer.md rule 7). */
  issuedAt: number;
}

declare global {
  namespace Express {
    interface Locals {
      /** Filled by requirePortal for every request that passes it. */
      portal?: PortalContext;
    }
  }
}

/** Throws if used on a route without requirePortal (a bug, not a user error). */
export function getPortalContext(res: Response): PortalContext {
  const portal = res.locals.portal;
  if (!portal) throw new Error("getPortalContext() called on a route without requirePortal");
  return portal;
}
