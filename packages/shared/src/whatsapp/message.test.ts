import { describe, expect, it } from "vitest";
import { buildNamedInvitationLink, buildWaLink, renderMessage, tidyFreeGuestName, type WaMessageValues } from "./message";

const values: WaMessageValues = {
  guestName: "Pak Ahmad",
  link: "https://come.test/budi-ani?g=k7x2p9",
  title: "Budi & Ani",
  eventDate: "2026-12-12",
};

describe("renderMessage", () => {
  it("replaces every variable", () => {
    expect(renderMessage("{nama_tamu}|{link_undangan}|{judul_acara}|{tanggal_acara}", values)).toBe(
      "Pak Ahmad|https://come.test/budi-ani?g=k7x2p9|Budi & Ani|Sabtu, 12 Desember 2026",
    );
  });

  it("replaces a variable used more than once", () => {
    expect(renderMessage("{nama_tamu}, ya {nama_tamu}", values)).toBe("Pak Ahmad, ya Pak Ahmad");
  });

  it("leaves unknown, misspelled and differently cased variables as they are", () => {
    expect(renderMessage("{nama} {Nama_Tamu} { nama_tamu } {nama_tamu", values)).toBe(
      "{nama} {Nama_Tamu} { nama_tamu } {nama_tamu",
    );
  });

  it("does not process the replacements again (one pass)", () => {
    const message = renderMessage("Halo {nama_tamu}: {link_undangan}", { ...values, guestName: "{link_undangan} $& $1 $$" });
    expect(message).toBe("Halo {link_undangan} $& $1 $$: https://come.test/budi-ani?g=k7x2p9");
  });

  it("leaves the title and date variables when they are still empty", () => {
    expect(renderMessage("{judul_acara} {tanggal_acara}", { ...values, title: "", eventDate: null })).toBe(
      "{judul_acara} {tanggal_acara}",
    );
  });

  it("keeps line breaks and emoji", () => {
    expect(renderMessage("Halo {nama_tamu} 🙏\n\nBuka:\n{link_undangan} 💍", values)).toBe(
      "Halo Pak Ahmad 🙏\n\nBuka:\nhttps://come.test/budi-ani?g=k7x2p9 💍",
    );
  });
});

describe("buildWaLink", () => {
  it("builds a wa.me link with the encoded text", () => {
    expect(buildWaLink("6281234567890", "Halo Pak & Bu #1 +62?")).toBe(
      "https://wa.me/6281234567890?text=Halo%20Pak%20%26%20Bu%20%231%20%2B62%3F",
    );
  });

  it("encodes line breaks and emoji as UTF-8 so they survive", () => {
    const link = buildWaLink("6281234567890", "a\n\nb 💍");
    expect(link).toBe("https://wa.me/6281234567890?text=a%0A%0Ab%20%F0%9F%92%8D");
    expect(decodeURIComponent(new URL(link).searchParams.get("text") ?? "")).toBe("a\n\nb 💍");
  });

  it("keeps only the digits of the number", () => {
    expect(buildWaLink("+60 12-345 6789", "x")).toBe("https://wa.me/60123456789?text=x");
  });

  it("does not throw on half an emoji", () => {
    expect(buildWaLink("6281234567890", "a\uD83D")).toBe("https://wa.me/6281234567890?text=a%EF%BF%BD");
  });
});

describe("tidyFreeGuestName / buildNamedInvitationLink", () => {
  it("tidies spaces and caps the length like the invitation page", () => {
    expect(tidyFreeGuestName("  Pak   Ahmad ")).toBe("Pak Ahmad");
    expect(tidyFreeGuestName("a".repeat(150))).toHaveLength(100);
    expect(tidyFreeGuestName("   ")).toBeNull();
    expect(tidyFreeGuestName(undefined)).toBeNull();
  });

  it("adds the encoded name as ?to=", () => {
    expect(buildNamedInvitationLink("https://come.test/budi-ani", " Keluarga  Pak Ahmad & Bu ")).toBe(
      "https://come.test/budi-ani?to=Keluarga%20Pak%20Ahmad%20%26%20Bu",
    );
  });

  it("is the general link without a name", () => {
    expect(buildNamedInvitationLink("https://come.test/budi-ani", "  ")).toBe("https://come.test/budi-ani");
  });
});
