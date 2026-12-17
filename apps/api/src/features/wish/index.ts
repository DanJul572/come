// Public surface of the wishes feature. Other features and app.ts import ONLY from here.
export { createWishAdminRouter } from "./wish.admin.routes";
export { createWishPortalRouter } from "./wish.portal.routes";
export { createWishPublicRouter } from "./wish.public.routes";
export { wishService, type WishActor } from "./wish.service";
