// Second, light public surface of the invitation-view feature: only what the root
// app/not-found.tsx needs. The root not-found is part of EVERY route, so importing it
// from index.ts (which also exports InvitationPage → the template registry) made every
// page of the site preload the CSS of all templates. Nothing here may import a template.
export { StatusPage } from "./components/StatusPage";
export { NOT_FOUND_METADATA } from "./lib/metadata";
