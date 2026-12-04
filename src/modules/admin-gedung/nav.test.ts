import { describe, expect, it } from "vitest";
import { ADMIN_GEDUNG_NAV } from "./nav";
import { ADMIN_GEDUNG_ROUTES } from "./routes";

describe("ADMIN_GEDUNG_NAV", () => {
  it("organizes menu items into 4 domain groups", () => {
    expect(ADMIN_GEDUNG_NAV.map((group) => group.label)).toEqual([
      "Ringkasan",
      "Pengelolaan Gedung",
      "Operasional Reservasi",
      "Layanan & Info",
    ]);
  });

  it("retains every top-level route and adds Persetujuan and Riwayat Reservasi sub-menus", () => {
    const hrefs = ADMIN_GEDUNG_NAV.flatMap((group) => group.items).map((item) => item.href);
    expect(hrefs).toEqual([
      ADMIN_GEDUNG_ROUTES.dashboard,
      ADMIN_GEDUNG_ROUTES.rooms,
      ADMIN_GEDUNG_ROUTES.lecturerSchedule,
      ADMIN_GEDUNG_ROUTES.internalReservation,
      ADMIN_GEDUNG_ROUTES.reservations,
      ADMIN_GEDUNG_ROUTES.reports,
      ADMIN_GEDUNG_ROUTES.announcements,
    ]);

    const kelola = ADMIN_GEDUNG_NAV[2].items.find((item) => item.href === ADMIN_GEDUNG_ROUTES.reservations);
    expect(kelola?.children).toEqual([
      { label: "Persetujuan", href: ADMIN_GEDUNG_ROUTES.reservationApprovals },
      { label: "Riwayat Reservasi", href: ADMIN_GEDUNG_ROUTES.reservationHistory },
    ]);
  });
});
