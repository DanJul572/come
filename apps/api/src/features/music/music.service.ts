import {
  musicInUseMessage,
  type CreateMusicData,
  type ListMusicQuery,
  type MusicItem,
  type PortalMusicOption,
  type UpdateMusicData,
} from "@come/shared";
import { AppError } from "../../shared/errors/AppError";
import { invitationService } from "../invitation";
import { isMusicInUse, musicRepository, type MusicRow } from "./music.repository";

/** Business rules of the music collection: docs/features/06-musik.md §5. */

export const MUSIC_NOT_FOUND_MESSAGE = "Musik tidak ditemukan";

function toItem(row: MusicRow, usedCounts: Map<string, number>): MusicItem {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    isActive: row.isActive,
    usedCount: usedCounts.get(row.id) ?? 0,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function countUses(id: string): Promise<number> {
  return (await invitationService.countByMusic()).get(id) ?? 0;
}

export const musicService = {
  /**
   * GET /api/portal/:token/music (docs/features/15-konten-customer.md rule 5): the active
   * music plus the invitation's own if it was deactivated (06 rule 3). No usage counts.
   */
  async portalOptions(invitationId: string): Promise<PortalMusicOption[]> {
    const { musicId } = await invitationService.getPortalSettings(invitationId);
    const rows = await musicRepository.findMany({});
    return rows
      .filter((row) => row.isActive || row.id === musicId)
      .map((row) => ({ id: row.id, title: row.title, url: row.url, isActive: row.isActive }));
  },

  async list(query: ListMusicQuery): Promise<MusicItem[]> {
    const [rows, usedCounts] = await Promise.all([
      musicRepository.findMany({ isActive: query.active }),
      invitationService.countByMusic(),
    ]);
    return rows.map((row) => toItem(row, usedCounts));
  },

  /** A new music is active and used by nobody yet. */
  async create(input: CreateMusicData): Promise<MusicItem> {
    const row = await musicRepository.create(input);
    return toItem(row, new Map());
  },

  /**
   * Title, URL and active status. Rule 12: the change applies at once to every invitation
   * that uses the music; deactivating only hides it from new choices (rule 3).
   */
  async update(id: string, input: UpdateMusicData): Promise<MusicItem> {
    const row = await musicRepository.update(id, input);
    if (!row) throw AppError.notFound(MUSIC_NOT_FOUND_MESSAGE);
    return toItem(row, await invitationService.countByMusic());
  },

  /** Rules 3–4: only a music that no invitation uses can be deleted, permanently. */
  async remove(id: string): Promise<void> {
    const row = await musicRepository.findById(id);
    if (!row) throw AppError.notFound(MUSIC_NOT_FOUND_MESSAGE);
    const usedCount = await countUses(id);
    if (usedCount > 0) throw AppError.conflict(musicInUseMessage(usedCount));

    try {
      await musicRepository.delete(id);
    } catch (error) {
      // An invitation picked the music between the count and the delete (§6).
      if (isMusicInUse(error)) throw AppError.conflict(musicInUseMessage(await countUses(id)));
      throw error;
    }
  },
};
