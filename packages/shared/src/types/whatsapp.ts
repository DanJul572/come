/** Response of GET/PUT/DELETE …/wa-message (docs/features/10-whatsapp.md §7). */
export interface WaMessageDetail {
  /** The message in use: the invitation's own, or the category default. */
  message: string;
  /** true = invitations.wa_message is null, the message follows the category default. */
  isDefault: boolean;
  /** The category default right now, for "Kembalikan ke Default". */
  defaultMessage: string;
  /** What renderMessage() needs besides the guest. */
  context: {
    title: string;
    /** YYYY-MM-DD, or null while the content has no date. */
    eventDate: string | null;
  };
}
