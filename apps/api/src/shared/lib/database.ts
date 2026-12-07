import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { PrismaClient } from "../../generated/prisma/client";
import { config } from "./config";

/**
 * ONE connection pool for the whole process. Prisma (through the pg adapter) and the
 * session store (connect-pg-simple) both use it, so the app never opens more than
 * `max` connections to PostgreSQL.
 */
export const pool = new pg.Pool({ connectionString: config.DATABASE_URL, max: 10 });

export const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

/** Called on shutdown and after tests so the process can exit cleanly. */
export async function closeDatabase(): Promise<void> {
  await prisma.$disconnect();
  await pool.end();
}
