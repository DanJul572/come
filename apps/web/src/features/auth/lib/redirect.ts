export const ADMIN_HOME_PATH = "/admin";
export const LOGIN_PATH = "/admin/login";

/**
 * Validates the ?next= value used to return to the page the admin was on before login.
 * Without this check, a link like /admin/login?next=https://evil.example would send
 * the admin to another site right after a successful login (open redirect).
 * Only paths inside /admin are accepted; "//evil.example" and "/\evil.example" are
 * rejected because browsers treat them as other hosts.
 */
export function getSafeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith(ADMIN_HOME_PATH)) return ADMIN_HOME_PATH;
  if (raw.startsWith("//") || raw.includes("\\")) return ADMIN_HOME_PATH;
  if (raw === LOGIN_PATH || raw.startsWith(`${LOGIN_PATH}?`)) return ADMIN_HOME_PATH;
  const rest = raw.slice(ADMIN_HOME_PATH.length);
  // "/adminevil" must not pass as an admin path.
  if (rest !== "" && !rest.startsWith("/") && !rest.startsWith("?")) return ADMIN_HOME_PATH;
  return raw;
}

export function buildLoginUrl(currentPath: string): string {
  return `${LOGIN_PATH}?next=${encodeURIComponent(currentPath)}`;
}
