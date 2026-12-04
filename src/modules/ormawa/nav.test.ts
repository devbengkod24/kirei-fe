import { describe, expect, it } from "vitest";
import { DOSEN_NAV, ORMAWA_NAV } from "./nav";
import { ORMAWA_ROUTES } from "./routes";

describe("ORMAWA_NAV and DOSEN_NAV", () => {
  it("organizes Ormawa navigation into 3 domain groups with all 8 routes", () => {
    expect(ORMAWA_NAV.map((group) => group.label)).toEqual([
      "Ringkasan",
      "Reservasi",
      "Informasi & Akun",
    ]);

    expect(ORMAWA_NAV.flatMap((group) => group.items).map((item) => item.href)).toEqual([
      ORMAWA_ROUTES.dashboard,
      ORMAWA_ROUTES.createReservation,
      ORMAWA_ROUTES.draftReservation,
      ORMAWA_ROUTES.reservationHistory,
      ORMAWA_ROUTES.announcements,
      ORMAWA_ROUTES.profile,
      ORMAWA_ROUTES.contact,
      ORMAWA_ROUTES.faq,
    ]);
  });

  it("removes draft and profile from Dosen navigation and renames the third group to Informasi & Bantuan", () => {
    expect(DOSEN_NAV.map((group) => group.label)).toEqual([
      "Ringkasan",
      "Reservasi",
      "Informasi & Bantuan",
    ]);

    const hrefs = DOSEN_NAV.flatMap((group) => group.items).map((item) => item.href);
    expect(hrefs).not.toContain(ORMAWA_ROUTES.draftReservation);
    expect(hrefs).not.toContain(ORMAWA_ROUTES.profile);
    expect(hrefs).toEqual([
      ORMAWA_ROUTES.dashboard,
      ORMAWA_ROUTES.createReservation,
      ORMAWA_ROUTES.reservationHistory,
      ORMAWA_ROUTES.announcements,
      ORMAWA_ROUTES.contact,
      ORMAWA_ROUTES.faq,
    ]);
  });
});
