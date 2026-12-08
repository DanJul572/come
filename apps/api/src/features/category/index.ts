// Public surface of the category feature. Other features and app.ts import ONLY from here.
export { createCategoryRouter } from "./category.routes";
export { categoryService } from "./category.service";
export { syncCategories } from "./category.sync";
export type { CategorySyncResult } from "./category.sync";
