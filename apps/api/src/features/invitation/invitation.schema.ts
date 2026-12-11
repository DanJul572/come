// Request schemas live in @come/shared because the web forms validate the same data.
// Re-exported so this feature has one import point.
export {
  checkSlugQuerySchema,
  createInvitationSchema,
  deleteInvitationSchema,
  listInvitationsQuerySchema,
  saveInvitationContentSchema,
  updateDemoMusicSchema,
  updateInvitationSettingsSchema,
  updatePortalSettingsSchema,
} from "@come/shared";
