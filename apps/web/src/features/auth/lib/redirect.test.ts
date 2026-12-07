import { describe, expect, it } from "vitest";
import { getSafeNextPath } from "./redirect";

describe("getSafeNextPath", () => {
  it.each([
    ["/admin/akun", "/admin/akun"],
    ["/admin", "/admin"],
    ["/admin?status=AKTIF", "/admin?status=AKTIF"],
  ])("keeps the admin path %s", (input, expected) => {
    expect(getSafeNextPath(input)).toBe(expected);
  });

  it.each([
    [null],
    ["https://evil.example"],
    ["//evil.example"],
    ["/admin\\evil"],
    ["/adminevil"],
    ["/admin/login"],
    ["/admin/login?next=/admin"],
    ["/kelola/abc"],
  ])("falls back to /admin for %s", (input) => {
    expect(getSafeNextPath(input)).toBe("/admin");
  });
});
