import { describe, expect, it } from "vitest";
import {
  detectCsvDelimiter,
  escapeCsvCell,
  findGuestCsvColumns,
  isScientificNotation,
  normalizeCsvHeader,
  toCsv,
} from "./csv";

describe("normalizeCsvHeader", () => {
  it.each([
    ["nama", "nama"],
    [" Nomor HP ", "nomor_hp"],
    ["no-hp", "no_hp"],
    ["﻿Nama", "nama"],
    ["NOMOR_WA", "nomor_wa"],
  ])("%j → %j", (input, expected) => {
    expect(normalizeCsvHeader(input)).toBe(expected);
  });
});

describe("findGuestCsvColumns", () => {
  it("finds the official columns in any order, ignoring other columns", () => {
    expect(findGuestCsvColumns(["catatan", "nomor_hp", "nama"])).toEqual({ ok: true, name: 2, phone: 1 });
  });

  it("accepts the aliases", () => {
    expect(findGuestCsvColumns(["Nama Tamu", "No WA"])).toEqual({ ok: true, name: 0, phone: 1 });
    expect(findGuestCsvColumns(["Name", "WhatsApp"])).toEqual({ ok: true, name: 0, phone: 1 });
    expect(findGuestCsvColumns(["nama", "HP"])).toEqual({ ok: true, name: 0, phone: 1 });
  });

  it("names the missing column and the headers it read", () => {
    expect(findGuestCsvColumns(["Nama", "Telepon"])).toEqual({
      ok: false,
      message: "Kolom nomor_hp tidak ditemukan. Header yang terbaca: Nama, Telepon.",
    });
    expect(findGuestCsvColumns(["a", "b"])).toEqual({
      ok: false,
      message: "Kolom nama dan nomor_hp tidak ditemukan. Header yang terbaca: a, b.",
    });
    expect(findGuestCsvColumns([""])).toMatchObject({ ok: false, message: expect.stringContaining("(kosong)") });
  });
});

describe("detectCsvDelimiter", () => {
  it("uses ; only when the header has ; and no ,", () => {
    expect(detectCsvDelimiter("nama;nomor_hp")).toBe(";");
    expect(detectCsvDelimiter("nama,nomor_hp")).toBe(",");
    expect(detectCsvDelimiter("nama,catatan;lain")).toBe(",");
    expect(detectCsvDelimiter("nama")).toBe(",");
  });
});

describe("isScientificNotation", () => {
  it.each(["6,28123E+12", "6.28123E+12", "6E+12", "6,28123e+12", " 6,28E+12 "])("%j is", (value) => {
    expect(isScientificNotation(value)).toBe(true);
  });
  it.each(["081234567890", "+62 812-3456", "Ahmad", ""])("%j is not", (value) => {
    expect(isScientificNotation(value)).toBe(false);
  });
});

describe("escapeCsvCell", () => {
  it("leaves plain text alone", () => {
    expect(escapeCsvCell("Ahmad")).toBe("Ahmad");
  });

  it("puts an apostrophe before text Excel would run as a formula", () => {
    expect(escapeCsvCell("=1+1")).toBe("'=1+1");
    expect(escapeCsvCell("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(escapeCsvCell("-Ahmad")).toBe("'-Ahmad");
    expect(escapeCsvCell("+cmd")).toBe("'+cmd");
  });

  it("keeps phone-like text as it is", () => {
    expect(escapeCsvCell("+62 812-3456-7890")).toBe("+62 812-3456-7890");
    expect(escapeCsvCell("-0812")).toBe("-0812");
  });

  it("quotes separators, quotes and newlines", () => {
    expect(escapeCsvCell("Ahmad, S.Pd")).toBe('"Ahmad, S.Pd"');
    expect(escapeCsvCell("a;b")).toBe('"a;b"');
    expect(escapeCsvCell('Si "Ucok"')).toBe('"Si ""Ucok"""');
    expect(escapeCsvCell("a\nb")).toBe('"a\nb"');
    expect(escapeCsvCell("=HYPERLINK(\"x\",\"y\")")).toBe('"\'=HYPERLINK(""x"",""y"")"');
  });
});

describe("toCsv", () => {
  it("starts with a BOM and uses CRLF", () => {
    expect(toCsv([["nama", "nomor_hp"], ["Ahmad, S.Pd", "0812"]])).toBe('﻿nama,nomor_hp\r\n"Ahmad, S.Pd",0812\r\n');
  });
});
