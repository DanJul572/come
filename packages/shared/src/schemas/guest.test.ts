import { describe, expect, it } from "vitest";
import { bulkDeleteGuestsSchema, guestInputSchema, listGuestsQuerySchema } from "./guest";

describe("guestInputSchema", () => {
  it("trims the name and normalizes the phone", () => {
    expect(guestInputSchema.parse({ name: "  Pak Ahmad ", phone: "0812-3456-7890" })).toEqual({
      name: "Pak Ahmad",
      phone: "6281234567890",
    });
  });

  it("rejects an empty name, a long name and a bad phone", () => {
    const result = guestInputSchema.safeParse({ name: " ", phone: "123" });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual(["name", "phone"]);
    expect(guestInputSchema.safeParse({ name: "a".repeat(101), phone: "081234567890" }).success).toBe(false);
  });
});

describe("listGuestsQuerySchema", () => {
  it("has defaults", () => {
    expect(listGuestsQuerySchema.parse({})).toEqual({ q: undefined, sent: "all", rsvp: "all", page: 1, pageSize: 10 });
  });

  it("ignores a one-character search and caps the page size", () => {
    expect(listGuestsQuerySchema.parse({ q: " a " }).q).toBeUndefined();
    expect(listGuestsQuerySchema.parse({ q: " ab " }).q).toBe("ab");
    expect(listGuestsQuerySchema.safeParse({ pageSize: "101" }).success).toBe(false);
    expect(listGuestsQuerySchema.safeParse({ sent: "maybe" }).success).toBe(false);
  });
});

describe("bulkDeleteGuestsSchema", () => {
  it("needs 1 to 1000 uuids", () => {
    expect(bulkDeleteGuestsSchema.safeParse({ ids: [] }).success).toBe(false);
    expect(bulkDeleteGuestsSchema.safeParse({ ids: ["x"] }).success).toBe(false);
    expect(bulkDeleteGuestsSchema.safeParse({ ids: ["0193a3c4-0000-7000-8000-000000000000"] }).success).toBe(true);
  });
});
