import { describe, expect, it } from "vitest";
import { getContactHref, getOrderHref, orderLinkProps } from "./order";

const template = { slug: "elegan-01", name: "Elegan 01", price: 150_000 };

describe("getOrderHref", () => {
  it("opens the online checkout when a payment gateway is set up (fitur 16)", () => {
    expect(getOrderHref(template, { onlineOrder: true, contactWhatsapp: "6281234567890" })).toBe("/pesan/elegan-01");
    expect(getOrderHref(template, { onlineOrder: true, contactWhatsapp: null })).toBe("/pesan/elegan-01");
  });

  it("otherwise opens the admin's WhatsApp with the template and its price", () => {
    const href = getOrderHref(template, { onlineOrder: false, contactWhatsapp: "6281234567890" });
    expect(href).toBe(
      `https://wa.me/6281234567890?text=${encodeURIComponent(
        "Halo, saya ingin memesan undangan digital dengan template Elegan 01 (Rp150.000).",
      )}`,
    );
  });

  it("gives no link without online ordering and without a contact number", () => {
    expect(getOrderHref(template, { onlineOrder: false, contactWhatsapp: null })).toBeNull();
  });
});

describe("orderLinkProps", () => {
  it("opens WhatsApp in a new tab and the checkout in the same one", () => {
    expect(orderLinkProps("/pesan/elegan-01")).toEqual({ href: "/pesan/elegan-01" });
    expect(orderLinkProps("https://wa.me/62")).toMatchObject({ target: "_blank" });
  });
});

describe("getContactHref", () => {
  it("uses a general greeting by default", () => {
    expect(getContactHref("6281234567890")).toContain("https://wa.me/6281234567890?text=Halo");
    expect(getContactHref(null)).toBeNull();
  });
});
