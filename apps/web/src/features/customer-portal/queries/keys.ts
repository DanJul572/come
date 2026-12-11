export const portalKeys = {
  all: ["portal"] as const,
  info: (token: string) => [...portalKeys.all, token, "info"] as const,
  content: (token: string) => [...portalKeys.all, token, "content"] as const,
  settings: (token: string) => [...portalKeys.all, token, "settings"] as const,
  music: (token: string) => [...portalKeys.all, token, "music"] as const,
};

/**
 * Every cached query of one portal: its own info, content and settings, and the guest,
 * WhatsApp and RSVP queries whose keys hold the scope { kind: "portal", token }.
 */
export function belongsToPortal(queryKey: readonly unknown[], token: string): boolean {
  return JSON.stringify(queryKey).includes(JSON.stringify(token));
}
