/**
 * Runs once when the Next.js server starts (not during `next build`): a wrong
 * environment stops the server here, before any page is served.
 */
export async function register(): Promise<void> {
  if (process.env["NEXT_RUNTIME"] !== "nodejs") return;
  const { getServerEnv } = await import("./shared/lib/server-env");
  getServerEnv();
}
