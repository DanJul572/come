import { describe, expect, it } from "vitest";
import { changedAgoText, endsInText, formatMonth, formatWeekdayDay, reminderText } from "./summary-text";

describe("endsInText", () => {
  it("counts WIB days until the end", () => {
    // ends_at is always 23:59:59 WIB (= 16:59:59 UTC).
    expect(endsInText("2026-12-10", "2026-12-10T16:59:59.000Z")).toBe("hari ini");
    expect(endsInText("2026-12-10", "2026-12-11T16:59:59.000Z")).toBe("besok");
    expect(endsInText("2026-12-10", "2026-12-17T16:59:59.000Z")).toBe("7 hari lagi");
  });
});

describe("changedAgoText", () => {
  it("uses WIB calendar days, then the date after 30 days", () => {
    expect(changedAgoText("2026-12-10", "2026-12-10T01:00:00.000Z")).toBe("hari ini");
    // 9 Dec 17.30 UTC is already 10 Dec 00.30 WIB.
    expect(changedAgoText("2026-12-10", "2026-12-09T17:30:00.000Z")).toBe("hari ini");
    expect(changedAgoText("2026-12-10", "2026-12-09T10:00:00.000Z")).toBe("kemarin");
    expect(changedAgoText("2026-12-10", "2026-12-07T10:00:00.000Z")).toBe("3 hari lalu");
    expect(changedAgoText("2026-12-10", "2026-11-10T10:00:00.000Z")).toBe("30 hari lalu");
    expect(changedAgoText("2026-12-10", "2026-11-02T10:00:00.000Z")).toBe("Sen, 2 Nov 2026");
  });
});

describe("formatting", () => {
  it("formats the day with its weekday and the month name", () => {
    expect(formatWeekdayDay("2026-12-17")).toBe("Kam, 17 Des 2026");
    expect(formatMonth(2026, 12)).toBe("Desember 2026");
    expect(formatMonth(2027, 1)).toBe("Januari 2027");
  });
});

describe("reminderText", () => {
  const base = { title: "Budi & Ani", slug: "budi-ani", customerName: "Budi", endsAt: "2026-12-17T16:59:59.000Z" };

  it("greets the customer and names the invitation and its last day", () => {
    expect(reminderText(base)).toBe(
      'Halo Budi, undangan "Budi & Ani" akan berakhir pada Kamis, 17 Desember 2026. Jika ingin memperpanjang, silakan balas pesan ini.',
    );
  });

  it("falls back to a plain greeting and to the slug", () => {
    expect(reminderText({ ...base, customerName: null, title: "" })).toBe(
      'Halo, undangan "budi-ani" akan berakhir pada Kamis, 17 Desember 2026. Jika ingin memperpanjang, silakan balas pesan ini.',
    );
  });
});
