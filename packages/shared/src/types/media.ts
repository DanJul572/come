/** Response of POST /api/admin/media (docs/features/05-media.md §7). */
export interface MediaUpload {
  id: string;
  /** e.g. /uploads/2026/12/<id>.webp */
  url: string;
  /** JPEG 1200×630 for link previews; null unless the upload asked for it (cover photo). */
  ogUrl: string | null;
  width: number;
  height: number;
}
