import { describe, expect, it } from "vitest";
import { waMessageField } from "./variables";

function errorOf(value: unknown) {
  const result = waMessageField.safeParse(value);
  return result.success ? null : result.error.issues[0]?.message;
}

describe("waMessageField", () => {
  it("accepts a message with {link_undangan} and trims it", () => {
    expect(waMessageField.parse("  Halo {nama_tamu}, buka {link_undangan}  ")).toBe(
      "Halo {nama_tamu}, buka {link_undangan}",
    );
  });

  it("turns Windows line breaks into \\n before counting", () => {
    expect(waMessageField.parse("Halo\r\n{link_undangan}\rx")).toBe("Halo\n{link_undangan}\nx");
    // 15 + 490 × 3 = 1485 characters as sent, 15 + 490 × 2 = 995 once normalized.
    expect(errorOf("{link_undangan}" + "\r\nx".repeat(490))).toBeNull();
  });

  it("rejects an empty message with ONE error", () => {
    const result = waMessageField.safeParse("   ");
    expect(result.error?.issues.map((issue) => issue.message)).toEqual(["Pesan wajib diisi"]);
  });

  it("rejects a message without {link_undangan}", () => {
    expect(errorOf("Halo {nama_tamu}")).toBe("Pesan wajib mengandung {link_undangan}");
  });

  it("allows exactly 1000 characters before variables are replaced", () => {
    const base = "{link_undangan}";
    expect(errorOf(base + "x".repeat(1000 - base.length))).toBeNull();
    expect(errorOf(base + "x".repeat(1001 - base.length))).toBe("Pesan maksimal 1000 karakter");
  });
});
