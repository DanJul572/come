import { GUEST_IMPORT_SCIENTIFIC_MESSAGE, INVALID_PHONE_MESSAGE } from "@come/shared";
import { describe, expect, it } from "vitest";
import { AppError } from "../../shared/errors/AppError";
import { decodeCsv, parseGuestCsv } from "./guest.import";

const utf8 = (text: string) => new TextEncoder().encode(text);

function fileErrorOf(bytes: Uint8Array): string {
  try {
    parseGuestCsv(bytes);
  } catch (error) {
    if (error instanceof AppError) return error.message;
    throw error;
  }
  throw new Error("expected the file to be refused");
}

describe("decodeCsv", () => {
  it("reads UTF-8 with and without BOM", () => {
    expect(decodeCsv(utf8("﻿nama"))).toBe("nama");
    expect(decodeCsv(utf8("André"))).toBe("André");
  });

  it("falls back to Windows-1252 for Excel files (rule 11)", () => {
    expect(decodeCsv(Uint8Array.from([0x41, 0x6e, 0x64, 0x72, 0xe9]))).toBe("André");
  });
});

describe("parseGuestCsv", () => {
  it("reads quotes, ; separators, aliases and other columns", () => {
    const rows = parseGuestCsv(utf8('No;Nama Tamu;No WA\r\n1;"Ahmad; S.Pd";0812-3456-7890\r\n2;"Si ""Ucok""";+62 812 3456 7891\r\n'));
    expect(rows).toEqual([
      { row: 2, rawName: "Ahmad; S.Pd", rawPhone: "0812-3456-7890", valid: { name: "Ahmad; S.Pd", phone: "6281234567890" }, reason: null },
      { row: 3, rawName: 'Si "Ucok"', rawPhone: "+62 812 3456 7891", valid: { name: 'Si "Ucok"', phone: "6281234567891" }, reason: null },
    ]);
  });

  it("skips empty lines but keeps Excel row numbers (rule 14)", () => {
    const rows = parseGuestCsv(utf8("nama,nomor_hp\n\nAhmad,081234567890\n,\nBudi,081234567891\n"));
    expect(rows.map((row) => row.row)).toEqual([3, 5]);
  });

  it("reads a cell with a newline as one row", () => {
    const rows = parseGuestCsv(utf8('nama,nomor_hp\n"Bapak\nAhmad",081234567890\nBudi,081234567891\n'));
    expect(rows.map((row) => [row.row, row.rawName])).toEqual([
      [2, "Bapak\nAhmad"],
      [3, "Budi"],
    ]);
  });

  it("gives the reason of each bad row (rule 15)", () => {
    const rows = parseGuestCsv(utf8("nama,nomor_hp\n,081234567890\nAhmad,123\nBudi,\"6,28123E+12\"\n,\n" + "x".repeat(101) + ",08\n"));
    expect(rows.map((row) => row.reason)).toEqual([
      "Nama wajib diisi",
      INVALID_PHONE_MESSAGE,
      GUEST_IMPORT_SCIENTIFIC_MESSAGE,
      `Nama maksimal 100 karakter; ${INVALID_PHONE_MESSAGE}`,
    ]);
  });

  it("refuses files without the columns, without data, too long, or unreadable", () => {
    expect(fileErrorOf(utf8("Nama,Telepon\nAhmad,0812\n"))).toBe(
      "Kolom nomor_hp tidak ditemukan. Header yang terbaca: Nama, Telepon.",
    );
    expect(fileErrorOf(utf8("nama,nomor_hp\n\n,\n"))).toBe("File tidak berisi data tamu");
    expect(fileErrorOf(utf8(""))).toBe("File tidak berisi data tamu");
    const many = ["nama,nomor_hp", ...Array.from({ length: 1001 }, (_, i) => `T${i},0812${String(i).padStart(8, "0")}`)];
    expect(fileErrorOf(utf8(many.join("\n")))).toMatch(/lebih dari 1\.000 baris/);
    expect(fileErrorOf(utf8('nama,nomor_hp\n"Ahmad,0812\n'))).toMatch(/tidak bisa dibaca/);
  });
});
