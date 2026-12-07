// Public surface of the auth feature. Other features and app.ts import ONLY from here.
export { getCurrentAdmin, requireAdmin } from "./auth.middleware";
export { createAuthRouter } from "./auth.routes";
export { authService } from "./auth.service";
export type { AdminProfile } from "./auth.types";
