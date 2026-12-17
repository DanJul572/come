import { describe, expect, it } from "vitest";
import { readAttendanceView } from "../customer-portal/components/PortalAttendanceTab";
import { wishApi, wishBasePath } from "./api/wish.api";
import { wishSummaryText } from "./components/WishManager";

describe("wish management (docs/features/17-ucapan.md §7–§8)", () => {
  it("uses the admin or the portal prefix", () => {
    expect(wishBasePath({ kind: "admin", invitationId: "inv-1" })).toBe("/admin/invitations/inv-1/wishes");
    expect(wishBasePath({ kind: "portal", token: "tok_1" })).toBe("/portal/tok_1/wishes");
    expect(wishApi.exportUrl({ kind: "portal", token: "tok_1" })).toBe("/api/portal/tok_1/wishes/export.csv");
  });

  it("writes the summary line of rule 29", () => {
    expect(wishSummaryText({ total: 32, hidden: 2 })).toBe("32 ucapan · 2 disembunyikan");
    expect(wishSummaryText({ total: 1200, hidden: 0 })).toBe("1.200 ucapan");
  });

  it("reads the Konfirmasi | Ucapan choice from ?view=", () => {
    expect(readAttendanceView("?tab=kehadiran&view=ucapan")).toBe("ucapan");
    expect(readAttendanceView("?tab=kehadiran")).toBe("konfirmasi");
    expect(readAttendanceView("?view=lain")).toBe("konfirmasi");
  });
});
