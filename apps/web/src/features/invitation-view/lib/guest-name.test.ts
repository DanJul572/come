import { describe, expect, it } from "vitest";
import { readGuestNameParam } from "./guest-name";

describe("readGuestNameParam", () => {
  it("returns the trimmed name with single spaces", () => {
    expect(readGuestNameParam("  Pak   Ahmad ")).toBe("Pak Ahmad");
  });

  it("takes the first value when the parameter is repeated", () => {
    expect(readGuestNameParam(["Andi", "Budi"])).toBe("Andi");
  });

  it("treats a missing or empty value as no name", () => {
    expect(readGuestNameParam(undefined)).toBeNull();
    expect(readGuestNameParam("   ")).toBeNull();
    expect(readGuestNameParam([])).toBeNull();
  });

  it("caps the name at 100 characters", () => {
    expect(readGuestNameParam("a".repeat(150))).toHaveLength(100);
  });

  it("keeps HTML as text (React escapes it when rendering)", () => {
    expect(readGuestNameParam("<b>Andi</b>")).toBe("<b>Andi</b>");
  });
});
