import { describe, expect, it } from "vitest";
import { getPortalAccessLevel } from "./access";

const now = new Date("2026-12-11T05:00:00.000Z");

describe("getPortalAccessLevel", () => {
  it.each([
    ["an active invitation", { status: "ACTIVE", endsAt: "2026-12-31T16:59:59.000Z" }, "write"],
    ["an ended invitation", { status: "ACTIVE", endsAt: "2026-12-10T16:59:59.000Z" }, "read"],
    ["a draft", { status: "DRAFT", endsAt: null }, "closed"],
    ["an inactive invitation", { status: "INACTIVE", endsAt: "2026-12-31T16:59:59.000Z" }, "closed"],
  ] as const)("%s → %s", (_case, invitation, level) => {
    expect(getPortalAccessLevel(invitation, now)).toBe(level);
  });
});
