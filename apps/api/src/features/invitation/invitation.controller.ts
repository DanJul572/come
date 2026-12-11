import type {
  ApiSuccessBody,
  InvitationActivation,
  InvitationDetail,
  InvitationListPage,
  InvitationPortalAccess,
  PortalContent,
  PortalSettings,
  PublishResult,
  SlugAvailability,
} from "@come/shared";
import type { Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../../shared/errors/AppError";
import { getPortalContext } from "../../shared/lib/portal-context";
import { getCurrentAdmin } from "../auth";
import {
  checkSlugQuerySchema,
  createInvitationSchema,
  deleteInvitationSchema,
  listInvitationsQuerySchema,
  saveInvitationContentSchema,
  updateDemoMusicSchema,
  updateInvitationSettingsSchema,
  updatePortalSettingsSchema,
} from "./invitation.schema";
import { invitationService } from "./invitation.service";

type IdParams = { id: string };
type CodeParams = { code: string };

const idSchema = z.uuid();

/** A malformed id can never exist: 404 instead of a database error. */
function invitationId(req: Request<IdParams>): string {
  const result = idSchema.safeParse(req.params.id);
  if (!result.success) throw AppError.notFound("Undangan tidak ditemukan");
  return result.data;
}

/** HTTP <-> service only. Endpoint list: docs/features/04-undangan.md §7. */
export const invitationController = {
  async list(req: Request, res: Response<ApiSuccessBody<InvitationListPage>>) {
    const query = listInvitationsQuerySchema.parse(req.query);
    res.json({ data: await invitationService.list(query) });
  },

  async create(req: Request, res: Response<ApiSuccessBody<InvitationDetail>>) {
    const input = createInvitationSchema.parse(req.body);
    res.status(201).json({ data: await invitationService.create(input, getCurrentAdmin(res).id) });
  },

  async checkSlug(req: Request, res: Response<ApiSuccessBody<SlugAvailability>>) {
    const query = checkSlugQuerySchema.parse(req.query);
    res.json({ data: await invitationService.checkSlug(query) });
  },

  async detail(req: Request<IdParams>, res: Response<ApiSuccessBody<InvitationDetail>>) {
    res.json({ data: await invitationService.getDetail(invitationId(req)) });
  },

  async saveContent(req: Request<IdParams>, res: Response<ApiSuccessBody<InvitationDetail>>) {
    const id = invitationId(req);
    const input = saveInvitationContentSchema.parse(req.body);
    res.json({ data: await invitationService.saveContent(id, input, { kind: "admin", adminId: getCurrentAdmin(res).id }) });
  },

  async updateSettings(req: Request<IdParams>, res: Response<ApiSuccessBody<InvitationDetail>>) {
    const id = invitationId(req);
    const input = updateInvitationSettingsSchema.parse(req.body);
    res.json({ data: await invitationService.updateSettings(id, input, getCurrentAdmin(res).id) });
  },

  async activate(req: Request<IdParams>, res: Response<ApiSuccessBody<InvitationActivation>>) {
    res.json({ data: await invitationService.activate(invitationId(req), getCurrentAdmin(res).id) });
  },

  async deactivate(req: Request<IdParams>, res: Response<ApiSuccessBody<InvitationDetail>>) {
    res.json({ data: await invitationService.deactivate(invitationId(req), getCurrentAdmin(res).id) });
  },

  async remove(req: Request<IdParams>, res: Response) {
    const id = invitationId(req);
    const input = deleteInvitationSchema.parse(req.body ?? {});
    await invitationService.delete(id, input);
    res.status(204).end();
  },

  async portalAccess(req: Request<IdParams>, res: Response<ApiSuccessBody<InvitationPortalAccess>>) {
    res.json({ data: await invitationService.getPortalAccess(invitationId(req)) });
  },

  async demoOfCategory(req: Request<CodeParams>, res: Response<ApiSuccessBody<InvitationDetail>>) {
    res.json({ data: await invitationService.getDemoDetail(req.params.code) });
  },

  async updateDemoMusic(req: Request<CodeParams>, res: Response<ApiSuccessBody<InvitationDetail>>) {
    const input = updateDemoMusicSchema.parse(req.body);
    res.json({ data: await invitationService.updateDemoMusic(req.params.code, input, getCurrentAdmin(res).id) });
  },
};

/** The customer's side, behind requirePortal (docs/features/15-konten-customer.md §7). */
export const invitationPortalController = {
  async content(_req: Request, res: Response<ApiSuccessBody<PortalContent>>) {
    res.json({ data: await invitationService.getPortalContent(getPortalContext(res).invitationId) });
  },

  async saveContent(req: Request, res: Response<ApiSuccessBody<PortalContent>>) {
    const input = saveInvitationContentSchema.parse(req.body);
    res.json({ data: await invitationService.savePortalContent(getPortalContext(res).invitationId, input) });
  },

  async publish(_req: Request, res: Response<ApiSuccessBody<PublishResult>>) {
    res.json({ data: await invitationService.publish(getPortalContext(res).invitationId) });
  },

  async settings(_req: Request, res: Response<ApiSuccessBody<PortalSettings>>) {
    res.json({ data: await invitationService.getPortalSettings(getPortalContext(res).invitationId) });
  },

  async updateSettings(req: Request, res: Response<ApiSuccessBody<PortalSettings>>) {
    const input = updatePortalSettingsSchema.parse(req.body);
    res.json({ data: await invitationService.updatePortalSettings(getPortalContext(res).invitationId, input) });
  },

  async checkSlug(req: Request, res: Response<ApiSuccessBody<SlugAvailability>>) {
    const { slug } = portalCheckSlugSchema.parse(req.query);
    res.json({ data: await invitationService.checkPortalSlug(getPortalContext(res).invitationId, slug) });
  },
};

const portalCheckSlugSchema = z.object({ slug: z.string({ error: "Isi slug" }) });
