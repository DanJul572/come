import type { PublicInvitationView } from "@come/shared";
import { describe, expect, it } from "vitest";
import { firstParam, resolveGuest, wishesPagePath } from "./guest";
import { buildInvitationMetadata } from "./metadata";
import { resolveSlugRoute, withQuery } from "./slug-route";

const ORIGIN = "https://domain.com";

const view: PublicInvitationView = {
  view: "invitation",
  status: "AKTIF",
  categoryCode: "pernikahan",
  templateSlug: "elegan-01",
  slug: "budi-ani",
  title: "Budi & Ani",
  content: {},
  music: null,
  rsvp: { open: true, maxPax: 2 },
  wishes: null,
  guest: null,
  og: {
    title: "The Wedding of Budi & Ani",
    description: "Sabtu, 12 Juni 2027 · Kami mengundang Anda",
    image: "/uploads/2026/12/abc-og.jpg",
    imageWidth: 1200,
    imageHeight: 630,
  },
};

describe("resolveGuest (questionnaire 07 A4)", () => {
  it("prefers the registered guest of ?g=, whose name is locked", () => {
    const rsvp = { attendance: "HADIR", pax: 2 } as const;
    expect(resolveGuest({ name: "Pak Ahmad", code: "k7x2p9", rsvp, wish: { message: "Selamat" } }, "Nama Bebas")).toEqual({
      name: "Pak Ahmad",
      code: "k7x2p9",
      registered: true,
      rsvp,
      wish: { message: "Selamat" },
    });
  });

  it("falls back to ?to=, then to nobody", () => {
    expect(resolveGuest(null, "Nama Bebas")).toEqual({
      name: "Nama Bebas",
      code: null,
      registered: false,
      rsvp: null,
      wish: null,
    });
    expect(resolveGuest(null, null)).toEqual({ name: null, code: null, registered: false, rsvp: null, wish: null });
  });

  it("reads the first value of a repeated parameter", () => {
    expect(firstParam(["a", "b"])).toBe("a");
    expect(firstParam("a")).toBe("a");
    expect(firstParam(undefined)).toBeNull();
  });
});

describe("resolveSlugRoute (questionnaire 07 B1)", () => {
  it("accepts a lower-case slug", () => {
    expect(resolveSlugRoute("budi-ani")).toEqual({ kind: "ok", slug: "budi-ani" });
  });

  it("sends capitals to the lower-case address", () => {
    expect(resolveSlugRoute("Budi-Ani")).toEqual({ kind: "redirect", slug: "budi-ani" });
  });

  it("refuses what can never be a slug, reserved words included", () => {
    expect(resolveSlugRoute("ab")).toEqual({ kind: "not-found" });
    expect(resolveSlugRoute("budi_ani")).toEqual({ kind: "not-found" });
    expect(resolveSlugRoute("-budi")).toEqual({ kind: "not-found" });
    expect(resolveSlugRoute("Admin")).toEqual({ kind: "not-found" });
  });

  it("keeps ?g= and ?to= on the redirect", () => {
    expect(withQuery("/budi-ani", { g: "k7x2p9", to: ["Pak Ahmad", "x"], kosong: undefined })).toBe(
      "/budi-ani?g=k7x2p9&to=Pak+Ahmad&to=x",
    );
    expect(withQuery("/budi-ani", {})).toBe("/budi-ani");
  });
});

describe("buildInvitationMetadata (rule 4, questionnaire 07 C1–C3)", () => {
  it("builds the title and a link preview with a full image URL, never indexed", () => {
    const metadata = buildInvitationMetadata(view, ORIGIN, "/budi-ani");
    expect(metadata.metadataBase?.toString()).toBe(`${ORIGIN}/`);
    expect(metadata.title).toEqual({ absolute: "The Wedding of Budi & Ani" });
    expect(metadata.description).toBe(view.og.description);
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.openGraph).toMatchObject({
      title: "The Wedding of Budi & Ani",
      url: "/budi-ani",
      type: "website",
      images: [{ url: "/uploads/2026/12/abc-og.jpg", width: 1200, height: 630 }],
    });
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("gives a status page only its title, without a photo", () => {
    const metadata = buildInvitationMetadata(
      { view: "ended", title: "Budi & Ani", pageTitle: "The Wedding of Budi & Ani" },
      ORIGIN,
      "/budi-ani",
    );
    expect(metadata.title).toEqual({ absolute: "The Wedding of Budi & Ani" });
    expect(metadata.openGraph).toEqual({ title: "The Wedding of Budi & Ani", url: "/budi-ani", type: "website" });
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});

describe("wishesPagePath (docs/features/17-ucapan.md rules 16 and 18)", () => {
  it("loads next pages by slug on the public page, by token in the preview, nowhere in the demo", () => {
    expect(wishesPagePath("public", "budi-ani", null)).toBe("/public/invitations/budi-ani/wishes");
    expect(wishesPagePath("preview", "budi-ani", "AbC_12-x")).toBe("/public/preview/AbC_12-x/wishes");
    expect(wishesPagePath("preview", "budi-ani", null)).toBeNull();
    expect(wishesPagePath("demo", null, null)).toBeNull();
  });
});
