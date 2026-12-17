import { describe, expect, it } from "vitest";
import type { ViewContext } from "../types";
import { getGuestDisplayName } from "./view";

function ctx(mode: ViewContext["mode"], name: string | null): ViewContext {
  return {
    mode,
    guest: { name, code: null, registered: false, rsvp: null, wish: null },
    invitation: { slug: null, rsvpOpen: true, rsvpMaxPax: 2 },
    wishes: null,
  };
}

describe("getGuestDisplayName", () => {
  it("shows the guest's name when there is one", () => {
    expect(getGuestDisplayName(ctx("public", "Pak Ahmad"))).toBe("Pak Ahmad");
  });

  it("greets everyone on the public page and shows a placeholder in demo and preview", () => {
    expect(getGuestDisplayName(ctx("public", null))).toBe("Bapak/Ibu/Saudara/i");
    expect(getGuestDisplayName(ctx("demo", null))).toBe("Nama Tamu");
    expect(getGuestDisplayName(ctx("preview", null))).toBe("Nama Tamu");
  });
});
