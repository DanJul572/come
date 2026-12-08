import { beforeEach, describe, expect, it } from "vitest";
import { clearOwnVersions, followsOwnSaves, recordOwnVersion } from "./own-versions";

describe("followsOwnSaves", () => {
  beforeEach(() => clearOwnVersions());

  it("is true for the same version", () => {
    expect(followsOwnSaves("v1", "v1")).toBe(true);
  });

  it("follows a chain of own saves", () => {
    recordOwnVersion("v1", "v2");
    recordOwnVersion("v2", "v3");
    expect(followsOwnSaves("v1", "v3")).toBe(true);
    expect(followsOwnSaves("v2", "v3")).toBe(true);
  });

  it("is false when someone else's change is in between", () => {
    // v1 → v2 by another admin (not recorded), then v2 → v3 by this tab.
    recordOwnVersion("v2", "v3");
    expect(followsOwnSaves("v1", "v3")).toBe(false);
  });

  it("is false for an unknown version", () => {
    expect(followsOwnSaves("v1", "v9")).toBe(false);
  });
});
