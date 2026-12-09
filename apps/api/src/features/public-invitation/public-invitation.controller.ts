import type { ApiSuccessBody, PublicInvitationResult, PublicInvitationView } from "@come/shared";
import type { Request, Response } from "express";
import { publicInvitationService } from "./public-invitation.service";

/** ?g=k7x2p9. Express gives an array when the parameter appears twice: the first one wins. */
function firstString(value: unknown): string | undefined {
  const first = Array.isArray(value) ? value[0] : value;
  return typeof first === "string" ? first : undefined;
}

/** HTTP <-> service only. Endpoint list: docs/features/07-tampilan-undangan.md §9. */
export const publicInvitationController = {
  async invitation(req: Request<{ slug: string }>, res: Response<ApiSuccessBody<PublicInvitationResult>>) {
    res.json({ data: await publicInvitationService.getPublic(req.params.slug, firstString(req.query["g"])) });
  },

  async preview(req: Request<{ token: string }>, res: Response<ApiSuccessBody<PublicInvitationResult>>) {
    res.json({ data: await publicInvitationService.getPreview(req.params.token) });
  },

  async demo(req: Request<{ templateSlug: string }>, res: Response<ApiSuccessBody<PublicInvitationView>>) {
    res.json({ data: await publicInvitationService.getDemo(req.params.templateSlug) });
  },
};
