import {
  WISH_NOT_FOUND_MESSAGE,
  listWishesQuerySchema,
  publicWishesQuerySchema,
  updateWishSchema,
  type ApiSuccessBody,
  type PublicWishPage,
  type WishItem,
  type WishListPage,
  type WishSubmitResult,
  type WishSummary,
} from "@come/shared";
import type { Request, Response } from "express";
import { uuidParam, type InvitationIdOf } from "../../shared/lib/invitation-scope";
import { wishService, type WishActor } from "./wish.service";

type InvitationParams = { id: string };
type WishParams = { id: string; wishId: string };

const wishId = (req: Request<WishParams>) => uuidParam(req.params.wishId, WISH_NOT_FOUND_MESSAGE);

/** The form and the list of the invitation pages (no login). Endpoints: docs/features/17-ucapan.md §7. */
export const wishPublicController = {
  async submit(req: Request<{ slug: string }>, res: Response<ApiSuccessBody<WishSubmitResult>>) {
    res.status(201).json({ data: await wishService.submit(req.params.slug, req.body) });
  },

  async page(req: Request<{ slug: string }>, res: Response<ApiSuccessBody<PublicWishPage>>) {
    const { cursor } = publicWishesQuerySchema.parse(req.query);
    res.json({ data: await wishService.publicPage(req.params.slug, cursor) });
  },

  async previewPage(req: Request<{ token: string }>, res: Response<ApiSuccessBody<PublicWishPage>>) {
    const { cursor } = publicWishesQuerySchema.parse(req.query);
    res.json({ data: await wishService.previewPage(req.params.token, cursor) });
  },
};

/** HTTP <-> service only. The admin routes and the portal routes each make one. */
export function createWishController(actor: WishActor, invitationIdOf: InvitationIdOf) {
  const invitationId = (req: Request<InvitationParams>, res: Response) => invitationIdOf(req, res);
  return {
    async list(req: Request<InvitationParams>, res: Response<ApiSuccessBody<WishListPage>>) {
      const query = listWishesQuerySchema.parse(req.query);
      res.json({ data: await wishService.list(invitationId(req, res), query, actor) });
    },

    async summary(req: Request<InvitationParams>, res: Response<ApiSuccessBody<WishSummary>>) {
      res.json({ data: await wishService.summary(invitationId(req, res), actor) });
    },

    /** Rule 31: UTF-8 with BOM (toCsv), as a download. */
    async exportCsv(req: Request<InvitationParams>, res: Response) {
      const { filename, content } = await wishService.exportCsv(invitationId(req, res), actor);
      res.set("Cache-Control", "no-store").type("text/csv; charset=utf-8").attachment(filename).send(content);
    },

    async update(req: Request<WishParams>, res: Response<ApiSuccessBody<WishItem>>) {
      const { isHidden } = updateWishSchema.parse(req.body);
      res.json({ data: await wishService.setHidden(invitationId(req, res), wishId(req), isHidden, actor) });
    },

    async remove(req: Request<WishParams>, res: Response) {
      await wishService.remove(invitationId(req, res), wishId(req), actor);
      res.status(204).end();
    },
  };
}
