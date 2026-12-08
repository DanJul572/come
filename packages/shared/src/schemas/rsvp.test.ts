import { describe, expect, it } from "vitest";
import { createRsvpSchema } from "./rsvp";

const schema = createRsvpSchema(2);

function issues(input: unknown) {
  const result = schema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }));
}

describe("createRsvpSchema", () => {
  it("accepts HADIR with 1 to maxPax people and trims the name", () => {
    expect(schema.parse({ name: "  Andi ", attendance: "HADIR", pax: 2 })).toEqual({
      name: "Andi",
      attendance: "HADIR",
      pax: 2,
    });
  });

  it("stores TIDAK_HADIR with pax 0 whatever was sent", () => {
    expect(schema.parse({ name: "Andi", attendance: "TIDAK_HADIR", pax: 5 }).pax).toBe(0);
  });

  it("rejects a pax outside 1..maxPax for HADIR and RAGU", () => {
    expect(issues({ name: "Andi", attendance: "HADIR", pax: 3 })).toEqual([{ path: "pax", message: "Jumlah orang 1–2" }]);
    expect(issues({ name: "Andi", attendance: "RAGU", pax: 0 })).toEqual([{ path: "pax", message: "Jumlah orang 1–2" }]);
  });

  it("requires a name and an attendance", () => {
    expect(issues({ name: " ", attendance: "", pax: 1 })).toEqual([
      { path: "name", message: "Nama wajib diisi" },
      { path: "attendance", message: "Pilih kehadiran" },
    ]);
  });

  it("limits the name to 100 characters", () => {
    expect(issues({ name: "a".repeat(101), attendance: "HADIR", pax: 1 })).toEqual([
      { path: "name", message: "Nama maksimal 100 karakter" },
    ]);
  });
});
