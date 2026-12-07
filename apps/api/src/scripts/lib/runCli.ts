import { ZodError } from "zod";
import { AppError } from "../../shared/errors/AppError";
import { closeDatabase } from "../../shared/lib/database";

/**
 * Runs a CLI task: prints expected errors (validation, conflict, ...) as short
 * messages instead of stack traces, sets the exit code, and always closes the
 * database pool so the process can exit.
 */
export async function runCli(task: () => Promise<void>): Promise<void> {
  try {
    await task();
  } catch (error) {
    process.exitCode = 1;
    if (error instanceof ZodError) {
      for (const issue of error.issues) console.error(`✗ ${issue.path.join(".")}: ${issue.message}`);
    } else if (error instanceof AppError || error instanceof Error) {
      console.error(`✗ ${error.message}`);
    } else {
      console.error(error);
    }
  } finally {
    await closeDatabase();
  }
}
