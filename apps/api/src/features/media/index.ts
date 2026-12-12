// Public surface of the media feature. Other features and app.ts import ONLY from here.
export { cleanupOrphanMedia, scheduleMediaCleanup } from "./media.cleanup";
export { createMediaPortalRouter, createMediaRouter } from "./media.routes";
export { mediaService } from "./media.service";
export { copyStarterImages, loadStarterAssets, resetStarterAssetsForTests, type StarterAsset } from "./media.starter";
export { ensureUploadDir } from "./media.storage";
