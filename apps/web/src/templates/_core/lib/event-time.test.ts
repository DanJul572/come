import { describe, expect, it } from "vitest";
import { formatEventTime, getEventStartTime } from "./event-time";

describe("getEventStartTime", () => {
  it("reads the time in the event's own time zone", () => {
    const event = { tanggal: "2027-06-12", jamMulai: "08:00", zonaWaktu: "WIB" } as const;
    expect(new Date(getEventStartTime(event)!).toISOString()).toBe("2027-06-12T01:00:00.000Z");
    expect(new Date(getEventStartTime({ ...event, zonaWaktu: "WIT" })!).toISOString()).toBe(
      "2027-06-11T23:00:00.000Z",
    );
  });

  it("uses midnight without a start time and null without a valid date", () => {
    expect(new Date(getEventStartTime({ tanggal: "2027-06-12", jamMulai: "", zonaWaktu: "WITA" })!).toISOString()).toBe(
      "2027-06-11T16:00:00.000Z",
    );
    expect(getEventStartTime({ tanggal: "", jamMulai: "08:00", zonaWaktu: "WIB" })).toBeNull();
    expect(getEventStartTime({ tanggal: "2027-02-30", jamMulai: "08:00", zonaWaktu: "WIB" })).toBeNull();
  });
});

describe("formatEventTime", () => {
  it("shows start and end time with the zone", () => {
    expect(formatEventTime({ tanggal: "", jamMulai: "08:00", jamSelesai: "10:00", zonaWaktu: "WIB" })).toBe(
      "08.00 – 10.00 WIB",
    );
  });

  it("shows 'selesai' without an end time and nothing without a start time", () => {
    expect(formatEventTime({ tanggal: "", jamMulai: "11:00", jamSelesai: "", zonaWaktu: "WITA" })).toBe(
      "11.00 WITA – selesai",
    );
    expect(formatEventTime({ tanggal: "", jamMulai: "", zonaWaktu: "WIB" })).toBe("");
  });
});
