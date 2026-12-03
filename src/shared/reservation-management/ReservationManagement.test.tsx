// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReservationRequest } from "@/types/reservation";
import { ReservationManagement } from "./ReservationManagement";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

afterEach(cleanup);

const HISTORY_ROW: ReservationRequest = {
  id: "res-ruangan-1",
  type: "ruangan",
  startsAt: "2026-12-03T08:00:00Z",
  endsAt: "2026-12-03T10:00:00Z",
  buildingName: "Gedung H",
  roomName: "H.7.2",
  status: "disetujui",
  borrowerName: "Himpunan Mahasiswa Sistem Informasi",
  borrowerDetail: "Ormawa",
  purpose: "Penelitian",
  phone: "081234567890",
  letterFileName: null,
  letterUrl: null,
  rejectionReason: null,
};

describe("ReservationManagement", () => {
  it("omits the duplicate Persetujuan / Riwayat segmented tabs while rendering leading controls", () => {
    render(
      <ReservationManagement
        tipe="ruangan"
        tab="persetujuan"
        reservations={[]}
        roomCodes={null}
        leading={<div>Pengalih Tipe</div>}
      />,
    );

    expect(screen.queryByRole("navigation", { name: "Tab reservasi" })).toBeNull();
    expect(screen.getByText("Pengalih Tipe")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Kelola Reservasi" })).toBeTruthy();
  });

  it("places the Unduh Laporan button in the same header row as the leading type switcher", () => {
    render(
      <ReservationManagement
        tipe="ruangan"
        tab="riwayat"
        reservations={[HISTORY_ROW]}
        roomCodes={null}
        leading={<div>Pengalih Tipe</div>}
      />,
    );

    const leading = screen.getByText("Pengalih Tipe");
    const downloadButton = screen.getByRole("button", { name: /Unduh Laporan/ });
    const headerRow = leading.parentElement;

    expect(headerRow).toBeTruthy();
    expect(headerRow?.contains(downloadButton)).toBe(true);
    expect(headerRow?.className).toContain("lg:flex-row");
    expect(headerRow?.className).toContain("lg:items-center");
    expect(headerRow?.className).toContain("lg:justify-between");
  });
});
