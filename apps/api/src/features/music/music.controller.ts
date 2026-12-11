import type { ApiSuccessBody, MusicItem, PortalMusicOption } from "@come/shared";
import type { Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../../shared/errors/AppError";
import { getPortalContext } from "../../shared/lib/portal-context";
import { createMusicSchema, listMusicQuerySchema, updateMusicSchema } from "./music.schema";
import { MUSIC_NOT_FOUND_MESSAGE, musicService } from "./music.service";

type IdParams = { id: string };

const idSchema = z.uuid();

/** A malformed id can never exist: 404 instead of a database error. */
function musicId(req: Request<IdParams>): string {
  const result = idSchema.safeParse(req.params.id);
  if (!result.success) throw AppError.notFound(MUSIC_NOT_FOUND_MESSAGE);
  return result.data;
}

/** HTTP <-> service only. Endpoint list: docs/features/06-musik.md §7. */
export const musicController = {
  async list(req: Request, res: Response<ApiSuccessBody<MusicItem[]>>) {
    const query = listMusicQuerySchema.parse(req.query);
    res.json({ data: await musicService.list(query) });
  },

  async create(req: Request, res: Response<ApiSuccessBody<MusicItem>>) {
    const input = createMusicSchema.parse(req.body);
    res.status(201).json({ data: await musicService.create(input) });
  },

  async update(req: Request<IdParams>, res: Response<ApiSuccessBody<MusicItem>>) {
    const id = musicId(req);
    const input = updateMusicSchema.parse(req.body);
    res.json({ data: await musicService.update(id, input) });
  },

  async remove(req: Request<IdParams>, res: Response) {
    await musicService.remove(musicId(req));
    res.status(204).end();
  },
};

/** The customer's music choices, behind requirePortal (docs/features/15-konten-customer.md §7). */
export const musicPortalController = {
  async list(_req: Request, res: Response<ApiSuccessBody<PortalMusicOption[]>>) {
    res.json({ data: await musicService.portalOptions(getPortalContext(res).invitationId) });
  },
};
