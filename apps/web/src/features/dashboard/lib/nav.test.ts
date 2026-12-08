import { describe, expect, it } from "vitest";
import { isNavItemActive } from "./nav";

describe("isNavItemActive", () => {
  it("marks Ringkasan active only on /admin itself", () => {
    expect(isNavItemActive("/admin", "/admin")).toBe(true);
    expect(isNavItemActive("/admin", "/admin/kategori")).toBe(false);
  });

  it("marks other items active on their page and sub-pages", () => {
    expect(isNavItemActive("/admin/kategori", "/admin/kategori")).toBe(true);
    expect(isNavItemActive("/admin/kategori", "/admin/kategori/pernikahan")).toBe(true);
  });

  it("does not match a longer name with the same prefix", () => {
    expect(isNavItemActive("/admin/kategori", "/admin/kategori-lain")).toBe(false);
  });
});
