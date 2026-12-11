import { describe, expect, it } from "vitest";
import { getContactHref, getOrderHref } from "./order";

describe("getOrderHref", () => {
  it("opens the admin's WhatsApp with the template and its price", () => {
    const href = getOrderHref({ name: "Elegan 01", price: 150_000 }, "6281234567890");
    expect(href).toBe(
      `https://wa.me/6281234567890?text=${encodeURIComponent(
        "Halo, saya ingin memesan undangan digital dengan template Elegan 01 (Rp150.000).",
      )}`,
    );
  });

  it("gives no link without a contact number", () => {
    expect(getOrderHref({ name: "Elegan 01", price: 150_000 }, null)).toBeNull();
  });
});

describe("getContactHref", () => {
  it("uses a general greeting by default", () => {
    expect(getContactHref("6281234567890")).toContain("https://wa.me/6281234567890?text=Halo");
    expect(getContactHref(null)).toBeNull();
  });
});
