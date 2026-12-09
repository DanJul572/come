import { createDefaultContent, getCategory, pickEnabledSections, templates, type InvitationContent } from "@come/shared";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { InvitationRenderer } from "./InvitationRenderer";
import { loadTemplate } from "./registry";
import type { ViewContext } from "./types";

// next/font is a build-time transform of Next.js; in tests every font is just "no class".
// A Proxy, so a new template's fonts work without touching this test.
vi.mock("next/font/google", () => {
  const font = () => ({ className: "", variable: "", style: {} });
  return new Proxy({}, { has: () => true, get: (_target, key) => (key === "then" ? undefined : font) });
});

const previewCtx: ViewContext = {
  mode: "preview",
  guest: { name: null, code: null, registered: false, rsvp: null },
  invitation: { slug: "budi-ani", rsvpOpen: true, rsvpMaxPax: 2 },
};

/** Every section switched on, so each one is drawn. */
function allEnabled(content: InvitationContent): InvitationContent {
  return Object.fromEntries(Object.entries(content).map(([key, entry]) => [key, { ...entry, enabled: true }]));
}

async function render(slug: string, content: InvitationContent, ctx: ViewContext = previewCtx): Promise<string> {
  const template = await loadTemplate(slug);
  if (!template) throw new Error(`template ${slug} not found`);
  return renderToString(
    createElement(InvitationRenderer, {
      template,
      content: pickEnabledSections(content) as Record<string, unknown>,
      ctx,
      music: { url: "https://contoh.com/lagu.mp3" },
    }),
  );
}

describe.each(templates.map((template) => template.slug))("template %s", (slug) => {
  const category = getCategory(templates.find((template) => template.slug === slug)!.categoryCode)!;

  it("draws a draft whose content is still empty, every section on (questionnaire 07 B3)", async () => {
    const empty = allEnabled(createDefaultContent(category) as InvitationContent);
    const html = await render(slug, empty);
    expect(html).toContain("Buka Undangan");
    expect(html).toContain("Nama Tamu"); // placeholder greeting of preview mode
  });

  it("draws the demo content with a guest name as plain text", async () => {
    const html = await render(slug, category.demoContent as InvitationContent, {
      ...previewCtx,
      mode: "public",
      guest: { name: "<b>Pak Ahmad</b>", code: null, registered: false, rsvp: null },
    });
    expect(html).toContain("&lt;b&gt;Pak Ahmad&lt;/b&gt;");
    expect(html).not.toContain("<b>Pak Ahmad</b>");
  });
});
