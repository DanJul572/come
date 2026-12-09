import { describe, expect, it } from "vitest";
import { getCsvFileError } from "./csv-file";

describe("getCsvFileError", () => {
  it("accepts a .csv up to 1 MB", () => {
    expect(getCsvFileError({ name: "Tamu.CSV", size: 1024 * 1024 })).toBeNull();
  });
  it("refuses other files and big files", () => {
    expect(getCsvFileError({ name: "tamu.xlsx", size: 10 })).toMatch(/\.csv/);
    expect(getCsvFileError({ name: "tamu.csv", size: 1024 * 1024 + 1 })).toMatch(/1 MB/);
  });
});
