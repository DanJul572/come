/** Response shapes of the wishes endpoints (docs/features/17-ucapan.md §7). */

/**
 * One wish as the invitation page shows it: an allow-list of fields (rule 22). Never the
 * guest, whether the sender is registered, or whether it is hidden.
 */
export interface PublicWish {
  id: string;
  name: string;
  message: string;
  /** Last time the guest sent or updated it (rule 21), ISO 8601. */
  sentAt: string;
}

/** GET /api/public/{invitations/:slug,preview/:token}/wishes?cursor= */
export interface PublicWishPage {
  items: PublicWish[];
  /** null = no older wish left (rule 16). */
  nextCursor: string | null;
}

/** The first page, sent with the invitation page itself (rule 16, fitur 07 §9). */
export interface PublicWishes extends PublicWishPage {
  /** Visible wishes of the invitation (rule 15). */
  total: number;
  /** false = the form shows "Ucapan sudah ditutup"; the list still shows (rule 6). */
  open: boolean;
}

/** POST /api/public/invitations/:slug/wishes (rule 7). */
export interface WishSubmitResult {
  wish: PublicWish;
  /**
   * false = the wish is hidden (a hidden wish updated by its guest, rule 5): the page does
   * not add it to the list nor to the count. Only ever about the sender's own wish.
   */
  listed: boolean;
}

/** One wish in the portal and the admin (rule 28). */
export interface WishItem {
  id: string;
  name: string;
  /** false = free link, or the guest was deleted afterwards (rule 19). */
  registered: boolean;
  message: string;
  isHidden: boolean;
  sentAt: string;
}

export interface WishListPage {
  items: WishItem[];
  /** Rows matching the filter, for paging. */
  total: number;
  page: number;
  pageSize: number;
}

/** Rule 29: "32 ucapan · 2 disembunyikan", over every wish, never the filtered list. */
export interface WishSummary {
  total: number;
  visible: number;
  hidden: number;
}
