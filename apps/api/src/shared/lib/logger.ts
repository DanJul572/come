import { config } from "./config";

type LogLevel = "info" | "warn" | "error";
type LogMeta = Record<string, unknown>;

/**
 * Minimal JSON logger: one line per event so logs are easy to grep or ship to a
 * log service later. Every module imports `logger` instead of calling console
 * directly, so replacing it (e.g. with pino) only touches this file.
 */
function write(level: LogLevel, message: string, meta?: LogMeta): void {
  // Keep test output readable: only warnings and errors are printed during tests.
  if (config.isTest && level === "info") return;
  const line = JSON.stringify({ time: new Date().toISOString(), level, message, ...meta });
  if (level === "error") console.error(line);
  else console.log(line);
}

export const logger = {
  info: (message: string, meta?: LogMeta) => write("info", message, meta),
  warn: (message: string, meta?: LogMeta) => write("warn", message, meta),
  error: (message: string, meta?: LogMeta) => write("error", message, meta),
};

/** Error objects do not serialize with JSON.stringify, so their fields are copied out. */
export function serializeError(error: unknown): LogMeta {
  if (error instanceof Error) {
    return { name: error.name, message: error.message, stack: error.stack };
  }
  return { value: String(error) };
}
