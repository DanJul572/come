// Prisma 7 no longer reads .env by itself, so it is loaded here for CLI commands
// (migrate, generate). Variables that already exist (e.g. set by tests) are NOT overwritten.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DATABASE_URL"],
  },
});
