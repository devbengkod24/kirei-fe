// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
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
    expect(headerRow?.contains(screen.getByRole("searchbox", { name: "Cari reservasi" }))).toBe(true);

    expect(headerRow).toBeTruthy();
    expect(headerRow?.contains(downloadButton)).toBe(true);
    expect(headerRow?.className).toContain("lg:flex-row");
    expect(headerRow?.className).toContain("lg:items-center");
    expect(headerRow?.className).toContain("lg:justify-between");
  });

  it("narrows the approval queue with the search box and the Filter popover", () => {
    const pending = { ...HISTORY_ROW, status: "menunggu_persetujuan" as const };
    render(
      <ReservationManagement
        tipe="ruangan"
        tab="persetujuan"
        reservations={[
          { ...pending, id: "a", borrowerName: "Prof. Aris", hardCopySubmitted: true },
          { ...pending, id: "b", borrowerName: "Ir. Budi", purpose: "Praktikum" },
        ]}
        roomCodes={null}
      />,
    );
    const table = () => within(screen.getByRole("table"));

    fireEvent.change(screen.getByRole("searchbox", { name: "Cari reservasi" }), { target: { value: "praktikum" } });
    expect(table().queryByText("Prof. Aris")).toBeNull();
    expect(table().getByText("Ir. Budi")).toBeTruthy();

    fireEvent.change(screen.getByRole("searchbox", { name: "Cari reservasi" }), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /^Filter/ }));
    const filter = within(screen.getByRole("dialog", { name: "Filter reservasi" }));
    fireEvent.click(within(filter.getByRole("group", { name: "Hard Copy" })).getByRole("radio", { name: "Sudah" }));
    fireEvent.click(filter.getByRole("button", { name: "Terapkan" }));
    expect(table().getByText("Prof. Aris")).toBeTruthy();
    expect(table().queryByText("Ir. Budi")).toBeNull();

    fireEvent.change(screen.getByRole("searchbox", { name: "Cari reservasi" }), { target: { value: "budi" } });
    expect(screen.getByText("Tidak ada reservasi yang cocok dengan pencarian atau filter.")).toBeTruthy();
  });
});
