// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { addDaysToKey, toWibDateKey, wibToIso } from "@/lib/date";
import type { Building } from "@/types/facility";
import { RoomReservationForm } from "./RoomReservationForm";

beforeAll(() => {
  // jsdom has no modal dialog support.
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false;
  };
});

afterEach(cleanup);

const BUILDINGS: Building[] = [
  {
    id: "gedung-h",
    name: "Gedung H",
    fakultasId: "fik",
    fakultasName: "Fakultas Ilmu Komputer",
    floors: [
      {
        id: "h-5",
        number: 5,
        planWidth: 600,
        planHeight: 400,
        rooms: [
          {
            id: "h-5-1",
            code: "H.5.1",
            category: "kelas",
            capacity: 40,
            x: 0,
            y: 0,
            width: 100,
            height: 80,
          },
        ],
      },
    ],
  },
  {
    id: "gedung-g",
    name: "Gedung G",
    fakultasId: "feb",
    fakultasName: "Fakultas Ekonomi dan Bisnis",
    floors: [
      {
        id: "g-2",
        number: 2,
        planWidth: 600,
        planHeight: 400,
        rooms: [
          {
            id: "g-2-1",
            code: "G.2.1",
            category: "meeting",
            capacity: 20,
            x: 0,
            y: 0,
            width: 100,
            height: 80,
          },
        ],
      },
    ],
  },
];

const RULES = ["Satu pemesan hanya dapat meminjam ruangan yang sama 1 kali dalam 1 hari."];

function futureNowIso() {
  const futureKey = addDaysToKey(toWibDateKey(new Date()), 10);
  return wibToIso(futureKey, "07:00");
}

describe("RoomReservationForm unified layout", () => {
  it("renders the unified top-filter and two-column layout for Ormawa and opens Detail Pemesanan with letter & draft", async () => {
    render(
      <RoomReservationForm
        buildings={BUILDINGS}
        bookings={[]}
        now={futureNowIso()}
        requester={{ name: "HMTI", fakultasId: "fik" }}
        mode="request"
        rules={RULES}
        links={{ history: "/reservasi/riwayat", drafts: "/reservasi/draft" }}
      />,
    );

    const topBar = screen.getByRole("region", { name: "Lokasi dan tanggal" });
    expect(within(topBar).getByLabelText("Lokasi :")).toBeTruthy();
    expect(within(topBar).getByLabelText("Lantai")).toBeTruthy();
    expect(within(topBar).getByLabelText("Tanggal")).toBeTruthy();
    expect(within(topBar).getByRole("button", { name: "Reservasi sekarang" })).toBeTruthy();
    expect(within(topBar).getByText("Ormawa dan UKM memesan paling cepat lusa.")).toBeTruthy();

    expect(screen.queryByText("Pemilihan Jam Reservasi")).toBeNull();
    expect(screen.queryByRole("group", { name: "Filter jenis ruangan" })).toBeNull();
    expect(screen.getByText("Upload berkas")).toBeTruthy();

    const detailPanel = screen.getByRole("region", { name: "Ruangan dipilih" });
    expect(within(detailPanel).getByText("Pilih ruangan pada kalender untuk melihat detailnya.")).toBeTruthy();
    expect(within(detailPanel).queryByRole("img")).toBeNull();
    expect(within(detailPanel).getByText(/pilih slot kosong pada kalender/i)).toBeTruthy();
    expect(within(detailPanel).getByText("Peraturan Reservasi")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Pilih H.5.1 slot 1 (07.00 - 07.50 WIB)" }));
    expect(within(detailPanel).getByText("Ruang: H.5.1")).toBeTruthy();
    expect(within(detailPanel).queryByRole("img")).toBeNull();
    expect(within(detailPanel).getByText(/07\.00 - 07\.50 WIB/)).toBeTruthy();

    fireEvent.click(within(topBar).getByRole("button", { name: "Reservasi sekarang" }));

    const dialog = await waitFor(() => screen.getByRole("dialog", { name: "Detail Pemesanan" }));
    expect(within(dialog).getByLabelText(/No HP/)).toBeTruthy();
    expect(within(dialog).getByLabelText(/Keperluan/)).toBeTruthy();
    expect(within(dialog).getByText(/Surat Peminjaman/)).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Simpan Draft" })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Pesan" })).toBeTruthy();
  });

  it("renders the unified layout for Dosen without H-2 notice, letter upload, or draft button", async () => {
    render(
      <RoomReservationForm
        buildings={BUILDINGS}
        bookings={[]}
        now={futureNowIso()}
        requester={{ name: "Dr. Budi", fakultasId: "fik" }}
        mode="request_without_letter"
        rules={RULES}
        links={{ history: "/reservasi/riwayat" }}
      />,
    );

    expect(screen.queryByText("Ormawa dan UKM memesan paling cepat lusa.")).toBeNull();
    expect(screen.queryByText("Upload berkas")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Pilih H.5.1 slot 1 (07.00 - 07.50 WIB)" }));
    fireEvent.click(screen.getByRole("button", { name: "Reservasi sekarang" }));

    const dialog = await waitFor(() => screen.getByRole("dialog", { name: "Detail Pemesanan" }));
    expect(within(dialog).getByLabelText(/No HP/)).toBeTruthy();
    expect(within(dialog).getByLabelText(/Keperluan/)).toBeTruthy();
    expect(within(dialog).queryByText(/Surat Peminjaman/)).toBeNull();
    expect(within(dialog).queryByRole("button", { name: "Simpan Draft" })).toBeNull();
    expect(within(dialog).getByRole("button", { name: "Pesan" })).toBeTruthy();
  });

  it("hides Lokasi for single-building Admin Gedung and shows Lokasi for multi-building Admin Universitas", async () => {
    const { rerender } = render(
      <RoomReservationForm
        buildings={[BUILDINGS[0]]}
        bookings={[]}
        now={futureNowIso()}
        requester={{ name: "Admin Gedung", fakultasId: "fik" }}
        mode="internal"
        rules={RULES}
        links={{ history: "/gedung/reservasi/riwayat" }}
      />,
    );

    expect(screen.queryByLabelText("Lokasi :")).toBeNull();
    expect(screen.getByText("Pilih lantai & tanggal")).toBeTruthy();

    rerender(
      <RoomReservationForm
        buildings={BUILDINGS}
        bookings={[]}
        now={futureNowIso()}
        requester={{ name: "Admin Univ", fakultasId: null }}
        mode="internal"
        rules={RULES}
        links={{ history: "/admin/reservasi/ruangan/riwayat" }}
      />,
    );

    expect(screen.getByLabelText("Lokasi :")).toBeTruthy();
    expect(screen.getByText("Pilih lokasi & tanggal")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Pilih H.5.1 slot 1 (07.00 - 07.50 WIB)" }));
    fireEvent.click(screen.getByRole("button", { name: "Reservasi sekarang" }));

    const dialog = await waitFor(() => screen.getByRole("dialog", { name: "Detail Pemesanan" }));
    expect(within(dialog).queryByLabelText(/No HP/)).toBeNull();
    expect(within(dialog).queryByText(/Surat Peminjaman/)).toBeNull();
    expect(within(dialog).queryByRole("button", { name: "Simpan Draft" })).toBeNull();
    expect(within(dialog).getByLabelText(/Keperluan/)).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Pesan" })).toBeTruthy();
  });
});
