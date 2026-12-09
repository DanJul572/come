/**
 * Titles of the invitation pages and their link previews (docs/features/07-tampilan-undangan.md
 * rule 4). Shared by the API, which puts them in the public response, and the tests.
 */

/** Page title while the invitation has no title yet (a draft seen through its preview link). */
export const DEFAULT_PAGE_TITLE = "Undangan Digital";

/** Size of every link preview image: the cover's OG version (fitur 05) and the template default. */
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

/** "The Wedding of Budi & Ani"; DEFAULT_PAGE_TITLE when the title is still empty. */
export function getPageTitle(ogTitlePrefix: string, title: string): string {
  const trimmed = title.trim();
  if (trimmed === "") return DEFAULT_PAGE_TITLE;
  return ogTitlePrefix ? `${ogTitlePrefix} ${trimmed}` : trimmed;
}

/** Title of a demo page, so a customer sees at once that it is a sample of a template. */
export function getDemoPageTitle(templateName: string): string {
  return `Demo Undangan — ${templateName}`;
}
