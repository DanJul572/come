import { describe, expect, it } from "vitest";
import { canChangeInPortal, getPortalAccessLevel } from "./access";

const now = new Date("2026-12-11T05:00:00.000Z");

describe("getPortalAccessLevel", () => {
  it.each([
    ["an active invitation", { status: "ACTIVE", endsAt: "2026-12-31T16:59:59.000Z", source: "ADMIN" }, "write"],
    ["an ended invitation", { status: "ACTIVE", endsAt: "2026-12-10T16:59:59.000Z", source: "ONLINE" }, "read"],
    ["a paid online draft", { status: "DRAFT", endsAt: null, source: "ONLINE" }, "prepare"],
    ["an admin draft", { status: "DRAFT", endsAt: null, source: "ADMIN" }, "closed"],
    ["an inactive invitation", { status: "INACTIVE", endsAt: "2026-12-31T16:59:59.000Z", source: "ONLINE" }, "closed"],
  ] as const)("%s → %s", (_case, invitation, level) => {
    expect(getPortalAccessLevel(invitation, now)).toBe(level);
  });

  it("lets the customer change things while preparing or live", () => {
    expect([canChangeInPortal("prepare"), canChangeInPortal("write")]).toEqual([true, true]);
    expect([canChangeInPortal("read"), canChangeInPortal("closed")]).toEqual([false, false]);
  });
});
