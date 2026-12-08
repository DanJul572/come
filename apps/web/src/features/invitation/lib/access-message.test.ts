import { describe, expect, it } from "vitest";
import { buildCustomerAccessMessage } from "./access-message";

const access = {
  title: "Budi & Ani",
  publicUrl: "https://domain.com/budi-ani",
  portalUrl: "https://domain.com/kelola/abc",
  pin: "042719",
};

describe("buildCustomerAccessMessage", () => {
  it("contains the invitation link, the portal link and the PIN", () => {
    const message = buildCustomerAccessMessage(access);
    expect(message).toContain('Undangan digital "Budi & Ani" sudah aktif.');
    expect(message).toContain("https://domain.com/budi-ani");
    expect(message).toContain("https://domain.com/kelola/abc");
    expect(message).toContain("PIN: 042719"); // leading zero kept
  });

  it("still reads well without a title", () => {
    expect(buildCustomerAccessMessage({ ...access, title: "" })).toMatch(/^Undangan digital Anda sudah aktif\./);
  });
});
