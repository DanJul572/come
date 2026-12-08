import { defineConfig } from "tsup";

/**
 * Production build: bundles the API into dist/ as plain JavaScript.
 * @come/shared is bundled IN (noExternal) because it is published as TypeScript
 * source; npm packages stay external and are loaded from node_modules.
 */
export default defineConfig({
  entry: {
    server: "src/server.ts",
    "scripts/admin-create": "src/scripts/admin-create.ts",
    "scripts/admin-deactivate": "src/scripts/admin-deactivate.ts",
    "scripts/media-cleanup": "src/scripts/media-cleanup.ts",
  },
  format: ["esm"],
  platform: "node",
  target: "node24",
  outDir: "dist",
  clean: true,
  sourcemap: true,
  noExternal: ["@come/shared"],
});
