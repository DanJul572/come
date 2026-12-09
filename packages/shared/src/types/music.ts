/** API response shapes of the music endpoints (docs/features/06-musik.md §7). */

/** One row of GET /api/admin/music and the response of POST / PUT. */
export interface MusicItem {
  id: string;
  title: string;
  /** Link to the audio file (https). */
  url: string;
  /** Can be chosen for an invitation. Invitations that already use it keep playing it. */
  isActive: boolean;
  /** Invitations whose music_id points here, any status, demo included (rule 9). */
  usedCount: number;
  createdAt: string;
  updatedAt: string;
}
