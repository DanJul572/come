import { describe, expect, it } from "vitest";
import { insertAtSelection } from "./insert-text";

describe("insertAtSelection", () => {
  it("inserts at the cursor and moves the cursor after the text", () => {
    expect(insertAtSelection("Halo !", 5, 5, "{nama_tamu}")).toEqual({ value: "Halo {nama_tamu}!", cursor: 16 });
  });

  it("replaces the selected text", () => {
    expect(insertAtSelection("Halo NAMA!", 5, 9, "{nama_tamu}")).toEqual({ value: "Halo {nama_tamu}!", cursor: 16 });
  });

  it("clamps positions outside the text", () => {
    expect(insertAtSelection("Hi", 10, 20, "!")).toEqual({ value: "Hi!", cursor: 3 });
  });
});
