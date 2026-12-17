import { createDefaultContent, getCategory, pickEnabledSections, templates, type InvitationContent } from "@come/shared";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { appendWishes, prependWish } from "./hooks/useWishes";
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
  guest: { name: null, code: null, registered: false, rsvp: null, wish: null },
  invitation: { slug: "budi-ani", rsvpOpen: true, rsvpMaxPax: 2 },
  wishes: { items: [], nextCursor: null, total: 0, open: true, pagePath: null },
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
      guest: { name: "<b>Pak Ahmad</b>", code: null, registered: false, rsvp: null, wish: null },
    });
    expect(html).toContain("&lt;b&gt;Pak Ahmad&lt;/b&gt;");
    expect(html).not.toContain("<b>Pak Ahmad</b>");
  });

  it("fills the RSVP form with a registered guest's previous answer (docs/features/09-rsvp.md rule 8)", async () => {
    const html = await render(slug, category.demoContent as InvitationContent, {
      ...previewCtx,
      mode: "public",
      guest: {
        name: "Pak Ahmad",
        code: "k7x2p9",
        registered: true,
        rsvp: { attendance: "RAGU", pax: 2 },
        wish: null,
      },
    });
    expect(html).toContain("Perbarui Konfirmasi");
    // Lookaheads: React decides the order of the attributes.
    expect(html).toMatch(/<input(?=[^>]*value="RAGU")(?=[^>]*checked)[^>]*>/);
    expect(html).toMatch(/<option(?=[^>]*value="2")(?=[^>]*selected)[^>]*>/);
    // Rule 7: the honeypot is in every form, out of the tab order.
    expect(html).toMatch(/<input(?=[^>]*name="website")(?=[^>]*tabindex="-1")[^>]*>/);
  });

  it("a guest without an answer gets an empty choice and Kirim Konfirmasi", async () => {
    const html = await render(slug, category.demoContent as InvitationContent);
    expect(html).toContain("Kirim Konfirmasi");
    expect(html).not.toContain("Perbarui Konfirmasi");
    expect(html).not.toMatch(/<input(?=[^>]*name="rsvp-attendance")(?=[^>]*checked)[^>]*>/);
  });

  it("draws the wishes right after the RSVP, with the form and the scrolling list (docs/features/17-ucapan.md)", async () => {
    const html = await render(slug, category.demoContent as InvitationContent, {
      ...previewCtx,
      wishes: {
        items: [
          { id: "w1", name: "<i>Rina</i>", message: "Selamat ya!\nSemoga bahagia.", sentAt: new Date().toISOString() },
        ],
        nextCursor: "abc",
        total: 12,
        open: true,
        pagePath: "/public/preview/x/wishes",
      },
    });
    const order = [...html.matchAll(/data-section="([a-z_]+)"/g)].map((match) => match[1]);
    expect(order[order.indexOf("rsvp") + 1]).toBe("ucapan");
    expect(html).toContain("Kirim Ucapan");
    expect(html).toContain("12 ucapan");
    expect(html).toContain("&lt;i&gt;Rina&lt;/i&gt;");
    expect(html).toMatch(/<div(?=[^>]*role="region")(?=[^>]*aria-label="Daftar ucapan")(?=[^>]*tabindex="0")[^>]*>/);
    expect(html).toContain("Muat lebih banyak");
    // Two forms, two honeypots, no id used twice.
    expect(html).toContain('id="rsvp-website"');
    expect(html).toContain('id="wish-website"');
  });

  it("fills the wish form of a registered guest and shows an empty list and a closed form", async () => {
    const own = await render(slug, category.demoContent as InvitationContent, {
      ...previewCtx,
      mode: "public",
      guest: { name: "Pak Ahmad", code: "k7x2p9", registered: true, rsvp: null, wish: { message: "Barakallah" } },
    });
    expect(own).toContain("Perbarui Ucapan");
    expect(own).toMatch(/<textarea[^>]*>Barakallah<\/textarea>/);
    expect(own).toContain("Jadilah yang pertama memberi ucapan.");

    const closed = await render(slug, category.demoContent as InvitationContent, {
      ...previewCtx,
      wishes: { items: [], nextCursor: null, total: 0, open: false, pagePath: null },
    });
    expect(closed).toContain("Ucapan sudah ditutup");
    expect(closed).not.toContain("Kirim Ucapan");
  });

  it("leaves the wishes out when the section is off", async () => {
    const content = structuredClone(category.demoContent) as InvitationContent;
    content["ucapan"] = { ...content["ucapan"]!, enabled: false };
    const html = await render(slug, content, { ...previewCtx, wishes: null });
    expect(html).not.toContain('data-section="ucapan"');
    expect(html).not.toContain("Kirim Ucapan");
  });
});

describe("appendWishes / prependWish", () => {
  const wish = (id: string) => ({ id, name: id, message: "x", sentAt: "2027-06-01T00:00:00.000Z" });

  it("never shows a wish twice", () => {
    expect(appendWishes([wish("a"), wish("b")], [wish("b"), wish("c")]).map((item) => item.id)).toEqual(["a", "b", "c"]);
    expect(prependWish([wish("a"), wish("b")], wish("b")).map((item) => item.id)).toEqual(["b", "a"]);
  });
});
