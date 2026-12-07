import type { AdminProfile } from "@come/shared";

declare global {
  namespace Express {
    interface Locals {
      /** Filled by requireAdmin for every request that passes it. */
      admin?: AdminProfile;
    }
  }
}

export type { AdminProfile };
