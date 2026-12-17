// Everything a template may use. Templates import ONLY from "@/templates/_core" (and
// @come/shared): logic stays here, the template only draws (rule §5.5).
export { CopyButton } from "./components/CopyButton";
export { EventDateTime } from "./components/EventDateTime";
export { GuestGreeting } from "./components/GuestGreeting";
export { MapsButton } from "./components/MapsButton";
export { RsvpHoneypot } from "./components/RsvpHoneypot";
export { WishSectionPending } from "./components/WishSectionPending";
export { YoutubeEmbed } from "./components/YoutubeEmbed";
export { OpenInvitationButton, useInvitationOpen } from "./CoverGate";
export { useCountdown } from "./hooks/useCountdown";
export type { CountdownParts } from "./hooks/useCountdown";
export { useCopyToClipboard } from "./hooks/useCopyToClipboard";
export { useRsvpForm } from "./hooks/useRsvpForm";
export { formatEventTime, getEventStartTime } from "./lib/event-time";
export { getGuestDisplayName } from "./lib/view";
export type { LayoutProps, SectionData, SectionProps, TemplateModule, ViewContent, ViewContext } from "./types";
