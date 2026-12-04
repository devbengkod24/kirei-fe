import { describe, expect, it } from "vitest";
import { ADMIN_UNIVERSITAS_NAV } from "./nav";
import { ADMIN_UNIVERSITAS_ROUTES, reservationsRoute } from "./routes";

describe("ADMIN_UNIVERSITAS_NAV", () => {
  it("organizes menu items into 4 domain groups", () => {
    expect(ADMIN_UNIVERSITAS_NAV.map((group) => group.label)).toEqual([
      "Ringkasan",
      "Operasional Reservasi",
      "Master Data & Aset",
      "Administrasi & Info",
    ]);
  });

  it("retains every top-level route without dropping existing menus", () => {
    const hrefs = ADMIN_UNIVERSITAS_NAV.flatMap((group) => group.items).map((item) => item.href);
    expect(hrefs).toEqual([
      ADMIN_UNIVERSITAS_ROUTES.dashboard,
      ADMIN_UNIVERSITAS_ROUTES.internalReservation,
      ADMIN_UNIVERSITAS_ROUTES.reservations,
      ADMIN_UNIVERSITAS_ROUTES.buildings,
      ADMIN_UNIVERSITAS_ROUTES.rooms,
      ADMIN_UNIVERSITAS_ROUTES.vehicles,
      ADMIN_UNIVERSITAS_ROUTES.users,
      ADMIN_UNIVERSITAS_ROUTES.announcements,
    ]);
  });

  it("exposes Persetujuan and Riwayat Reservasi sub-menus with accurate activePattern matchers", () => {
    const operasional = ADMIN_UNIVERSITAS_NAV[1].items;
    const kelola = operasional.find((item) => item.href === ADMIN_UNIVERSITAS_ROUTES.reservations);
    expect(kelola?.children).toHaveLength(2);

    const persetujuan = kelola?.children?.[0];
    const riwayat = kelola?.children?.[1];
    expect(persetujuan?.label).toBe("Persetujuan");
    expect(persetujuan?.href).toBe(reservationsRoute("ruangan", "persetujuan"));
    expect(riwayat?.label).toBe("Riwayat Reservasi");
    expect(riwayat?.href).toBe(reservationsRoute("ruangan", "riwayat"));

    const approvalRegex = new RegExp(persetujuan!.activePattern!);
    expect(approvalRegex.test("/admin/reservasi")).toBe(true);
    expect(approvalRegex.test("/admin/reservasi/gor")).toBe(true);
    expect(approvalRegex.test("/admin/reservasi/kendaraan/persetujuan")).toBe(true);
    expect(approvalRegex.test("/admin/reservasi/gor/riwayat")).toBe(false);

    const historyRegex = new RegExp(riwayat!.activePattern!);
    expect(historyRegex.test("/admin/reservasi/kendaraan/riwayat")).toBe(true);
    expect(historyRegex.test("/admin/reservasi/ruangan/persetujuan")).toBe(false);
    expect(historyRegex.test("/admin/reservasi")).toBe(false);
  });
});
