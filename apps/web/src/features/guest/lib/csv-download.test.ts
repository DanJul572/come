import { describe, expect, it } from "vitest";
import { failedRowsCsv } from "./csv-download";

describe("failedRowsCsv", () => {
  it("writes the failed rows with the reason, ready to import again", () => {
    const csv = failedRowsCsv([
      { row: 2, name: "Ahmad, S.Pd", phone: "123", reason: "Nomor WA tidak valid. Contoh: 0812-3456-7890" },
      { row: 5, name: "=cmd", phone: "+62 812", reason: "Nomor sudah terdaftar" },
    ]);
    expect(csv).toBe(
      "﻿nama,nomor_hp,alasan\r\n" +
        '"Ahmad, S.Pd",123,Nomor WA tidak valid. Contoh: 0812-3456-7890\r\n' +
        "'=cmd,+62 812,Nomor sudah terdaftar\r\n",
    );
  });
});
