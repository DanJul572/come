import { describe, expect, it } from "vitest";
import { buildRsvpCsv, formatWibDateTime, rsvpCsvFilename } from "./rsvp.export";

describe("RSVP export (rules 20–22)", () => {
  it("writes the time in WIB as YYYY-MM-DD HH:mm", () => {
    expect(formatWibDateTime("2026-12-09T03:05:00.000Z")).toBe("2026-12-09 10:05");
    expect(formatWibDateTime("2026-12-09T18:30:00.000Z")).toBe("2026-12-10 01:30");
  });

  it("names the file after the slug and the WIB day", () => {
    expect(rsvpCsvFilename("budi-ani", new Date("2026-12-09T18:30:00.000Z"))).toBe("rsvp-budi-ani-20261210.csv");
  });

  it("builds rows with labels, ya/tidak, display phone and quoted names", () => {
    const csv = buildRsvpCsv([
      {
        id: "1",
        name: "Ahmad, S.T.",
        registered: true,
        phone: "6281234567890",
        phoneDisplay: "0812-3456-7890",
        attendance: "RAGU",
        pax: 2,
        respondedAt: "2026-12-09T03:05:00.000Z",
      },
      {
        id: "2",
        name: "Siti Aminah",
        registered: false,
        phone: null,
        phoneDisplay: null,
        attendance: "TIDAK_HADIR",
        pax: 0,
        respondedAt: "2026-12-09T03:06:00.000Z",
      },
    ]);
    expect(csv).toBe(
      "﻿nama,terdaftar,nomor_hp,kehadiran,jumlah_orang,waktu_respons\r\n" +
        '"Ahmad, S.T.",ya,0812-3456-7890,Masih Ragu,2,2026-12-09 10:05\r\n' +
        "Siti Aminah,tidak,,Tidak Hadir,0,2026-12-09 10:06\r\n",
    );
  });
});
