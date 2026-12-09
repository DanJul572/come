import { describe, expect, it } from "vitest";
import { INVALID_PHONE_MESSAGE } from "../guest/phone";
import { MUSIC_REQUIRED_WHEN_ENABLED_MESSAGE } from "./music";
import {
  RSVP_DEADLINE_AFTER_ENDS_AT_MESSAGE,
  createInvitationSchema,
  listInvitationsQuerySchema,
  updateDemoMusicSchema,
  updateInvitationSettingsSchema,
} from "./invitation";

const settings = {
  templateSlug: "elegan-01",
  slug: "budi-ani",
  endsAt: "2027-01-31",
  rsvpDeadline: "2027-01-20",
  rsvpMaxPax: 2,
  musicId: null,
  musicEnabled: false,
  customerName: "Budi",
  customerPhone: "0812-3456-7890",
  updatedAt: "2026-12-08T10:00:00.000Z",
};

function issuesOf(result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) {
  return result.error?.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })) ?? [];
}

describe("createInvitationSchema", () => {
  it("normalizes the slug and the customer phone, and turns empty values into null", () => {
    expect(
      createInvitationSchema.parse({
        categoryCode: "pernikahan",
        templateSlug: "elegan-01",
        slug: " Budi-Ani ",
        customerName: "  ",
        customerPhone: "0812 3456 7890",
      }),
    ).toEqual({
      categoryCode: "pernikahan",
      templateSlug: "elegan-01",
      slug: "budi-ani",
      customerName: null,
      customerPhone: "6281234567890",
    });
  });

  it("accepts a request without customer data", () => {
    const result = createInvitationSchema.parse({ categoryCode: "pernikahan", templateSlug: "elegan-01", slug: "abc" });
    expect(result).toMatchObject({ customerName: null, customerPhone: null });
  });

  it("rejects an invalid phone number with a clear message", () => {
    const result = createInvitationSchema.safeParse({
      categoryCode: "pernikahan",
      templateSlug: "elegan-01",
      slug: "abc",
      customerPhone: "12345",
    });
    expect(issuesOf(result)).toEqual([{ path: "customerPhone", message: INVALID_PHONE_MESSAGE }]);
  });
});

describe("updateInvitationSettingsSchema", () => {
  it("accepts valid settings", () => {
    expect(updateInvitationSettingsSchema.parse(settings)).toMatchObject({ customerPhone: "6281234567890" });
  });

  it("accepts an RSVP deadline on the last day, or without ends_at", () => {
    expect(updateInvitationSettingsSchema.safeParse({ ...settings, rsvpDeadline: "2027-01-31" }).success).toBe(true);
    expect(updateInvitationSettingsSchema.safeParse({ ...settings, endsAt: null }).success).toBe(true);
  });

  it("rejects an RSVP deadline after ends_at, on the RSVP field (rule 19)", () => {
    const result = updateInvitationSettingsSchema.safeParse({ ...settings, rsvpDeadline: "2027-02-01" });
    expect(issuesOf(result)).toEqual([{ path: "rsvpDeadline", message: RSVP_DEADLINE_AFTER_ENDS_AT_MESSAGE }]);
  });

  it("rejects rsvpMaxPax outside 1–20 and impossible dates", () => {
    const result = updateInvitationSettingsSchema.safeParse({ ...settings, rsvpMaxPax: 21, endsAt: "2027-02-30" });
    expect(issuesOf(result)).toEqual([
      { path: "endsAt", message: "Format tanggal tidak valid" },
      { path: "rsvpMaxPax", message: "Maksimal 20 orang" },
    ]);
  });

  it("needs a chosen music when the music switch is on (fitur 06 rule 11)", () => {
    const musicId = "019b0000-0000-7000-8000-000000000000";
    const withoutMusic = updateInvitationSettingsSchema.safeParse({ ...settings, musicEnabled: true });
    expect(issuesOf(withoutMusic)).toEqual([{ path: "musicEnabled", message: MUSIC_REQUIRED_WHEN_ENABLED_MESSAGE }]);
    expect(updateInvitationSettingsSchema.safeParse({ ...settings, musicId, musicEnabled: true }).success).toBe(true);
    // A chosen music with the switch off is kept (the admin muted it).
    expect(updateInvitationSettingsSchema.safeParse({ ...settings, musicId, musicEnabled: false }).success).toBe(true);
  });
});

describe("listInvitationsQuerySchema", () => {
  it("defaults to the first page of 20", () => {
    expect(listInvitationsQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
  });

  it("reads numbers from the query string and checks the status", () => {
    expect(listInvitationsQuerySchema.parse({ page: "3", pageSize: "50", status: "BERAKHIR" })).toEqual({
      page: 3,
      pageSize: 50,
      status: "BERAKHIR",
    });
    expect(listInvitationsQuerySchema.safeParse({ status: "ACTIVE" }).success).toBe(false);
  });
});

describe("updateDemoMusicSchema", () => {
  const musicId = "0193a1b2-0000-7000-8000-000000000001";

  it("accepts a music with or without playing it, and no music at all", () => {
    expect(updateDemoMusicSchema.safeParse({ musicId, musicEnabled: true }).success).toBe(true);
    expect(updateDemoMusicSchema.safeParse({ musicId, musicEnabled: false }).success).toBe(true);
    expect(updateDemoMusicSchema.safeParse({ musicId: null, musicEnabled: false }).success).toBe(true);
  });

  it("refuses the switch without a music (fitur 06 rule 11)", () => {
    const result = updateDemoMusicSchema.safeParse({ musicId: null, musicEnabled: true });
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: ["musicEnabled"], message: MUSIC_REQUIRED_WHEN_ENABLED_MESSAGE }),
    ]);
  });

  it("refuses a malformed id", () => {
    expect(updateDemoMusicSchema.safeParse({ musicId: "bukan-uuid", musicEnabled: false }).success).toBe(false);
  });
});
