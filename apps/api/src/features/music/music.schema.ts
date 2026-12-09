// Request schemas live in @come/shared because the admin page validates the same data.
// Re-exported so this feature has one import point.
export { createMusicSchema, listMusicQuerySchema, updateMusicSchema } from "@come/shared";
export type { CreateMusicData, ListMusicQuery, UpdateMusicData } from "@come/shared";
