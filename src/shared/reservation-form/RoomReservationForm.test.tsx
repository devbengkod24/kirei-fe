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
    expect(within(topBar).getByLabelText("Lokasi")).toBeTruthy();
    expect(within(topBar).getByLabelText("Lantai")).toBeTruthy();
    expect(within(topBar).getByLabelText("Tanggal")).toBeTruthy();
    expect(within(topBar).queryByRole("button", { name: "Reservasi sekarang" })).toBeNull();
    expect(within(topBar).getByText("Ormawa dan UKM memesan paling cepat lusa.")).toBeTruthy();

    expect(screen.queryByRole("region", { name: "Ruangan dipilih" })).toBeNull();
    expect(screen.getByText("Upload berkas")).toBeTruthy();

    const checkoutBar = screen.getByRole("region", { name: "Ringkasan pilihan slot" });
    const emptyBtn = within(checkoutBar).getByRole("button", { name: "Pilih slot kosong pada kalender" }) as HTMLButtonElement;
    expect(emptyBtn.disabled).toBe(true);

    // Rules modal opens from the ⓘ button in the checkout bar
    fireEvent.click(within(checkoutBar).getByRole("button", { name: "Peraturan Reservasi" }));
    const rulesDialog = await waitFor(() => screen.getByRole("dialog", { name: "Peraturan Reservasi" }));
    expect(within(rulesDialog).getByText(RULES[0])).toBeTruthy();
    fireEvent.click(within(rulesDialog).getAllByRole("button", { name: "Tutup" })[0]);

    // Pick two separate slots on H.5.1 and H.5.2 (assuming multi-room / multi-slot on the same floor)
    fireEvent.click(screen.getByRole("button", { name: "Pilih H.5.1 slot 1 (07.00 - 07.50 WIB)" }));
    expect(within(checkoutBar).getByText("H.5.1 · 07.00 - 07.50")).toBeTruthy();
    const reviewBtn = within(checkoutBar).getByRole("button", { name: "Tinjau (1)" }) as HTMLButtonElement;
    expect(reviewBtn.disabled).toBe(false);

    fireEvent.click(reviewBtn);

    const dialog = await waitFor(() => screen.getByRole("dialog", { name: "Detail Pemesanan" }));
    expect(within(dialog).getByLabelText(/No HP/)).toBeTruthy();
    expect(within(dialog).getByLabelText(/Keperluan/)).toBeTruthy();
    expect(within(dialog).getByText(/Surat Peminjaman/)).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Simpan Draft" })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Pesan" })).toBeTruthy();
  });

  it("supports multi-room & multi-slot chips, chip removal, and clears selections when building, floor, or date changes", async () => {
    const multiBuilding: Building[] = [
      {
        ...BUILDINGS[0],
        floors: [
          {
            ...BUILDINGS[0].floors[0],
            rooms: [
              ...BUILDINGS[0].floors[0].rooms,
              {
                id: "h-5-2",
                code: "H.5.2",
                category: "lab",
                capacity: 30,
                x: 110,
                y: 0,
                width: 100,
                height: 80,
              },
            ],
          },
          {
            id: "h-6",
            number: 6,
            planWidth: 600,
            planHeight: 400,
            rooms: [
              {
                id: "h-6-1",
                code: "H.6.1",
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
      BUILDINGS[1],
    ];

    render(
      <RoomReservationForm
        buildings={multiBuilding}
        bookings={[]}
        now={futureNowIso()}
        requester={{ name: "HMTI", fakultasId: "fik" }}
        mode="request"
        rules={RULES}
        links={{ history: "/reservasi/riwayat", drafts: "/reservasi/draft" }}
      />,
    );

    const checkoutBar = screen.getByRole("region", { name: "Ringkasan pilihan slot" });
    fireEvent.click(screen.getByRole("button", { name: "Pilih H.5.1 slot 1 (07.00 - 07.50 WIB)" }));
    fireEvent.click(screen.getByRole("button", { name: "Pilih H.5.1 slot 3 (08.40 - 09.30 WIB)" }));
    fireEvent.click(screen.getByRole("button", { name: "Pilih H.5.2 slot 1 (07.00 - 07.50 WIB)" }));

    expect(within(checkoutBar).getByRole("button", { name: "Tinjau (3)" })).toBeTruthy();

    // Remove one chip directly from checkout bar
    fireEvent.click(within(checkoutBar).getByRole("button", { name: "Hapus pilihan H.5.1 08.40 - 09.30 WIB" }));
    expect(within(checkoutBar).getByRole("button", { name: "Tinjau (2)" })).toBeTruthy();

    // Opening Detail Pemesanan shows all remaining slots with single No HP / Keperluan / Surat
    fireEvent.click(within(checkoutBar).getByRole("button", { name: "Tinjau (2)" }));
    const dialog = await waitFor(() => screen.getByRole("dialog", { name: "Detail Pemesanan" }));
    expect(within(dialog).getByText("Daftar Slot Dipilih (2 slot)")).toBeTruthy();
    expect(within(dialog).getByText(/H\.5\.1 · 07\.00 - 07\.50 WIB/)).toBeTruthy();
    expect(within(dialog).getByText(/H\.5\.2 · 07\.00 - 07\.50 WIB/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Kembali" }));

    // Switching floor clears selections
    fireEvent.click(screen.getByRole("combobox", { name: "Lantai" }));
    fireEvent.click(screen.getByRole("option", { name: "6" }));
    expect((within(checkoutBar).getByRole("button", { name: "Pilih slot kosong pada kalender" }) as HTMLButtonElement).disabled).toBe(true);

    // Re-pick on floor 6 then switch building -> clears selections
    fireEvent.click(screen.getByRole("button", { name: "Pilih H.6.1 slot 1 (07.00 - 07.50 WIB)" }));
    expect(within(checkoutBar).getByRole("button", { name: "Tinjau (1)" })).toBeTruthy();
    fireEvent.click(screen.getByRole("combobox", { name: "Lokasi" }));
    fireEvent.click(screen.getByRole("option", { name: "Gedung G" }));
    expect((within(checkoutBar).getByRole("button", { name: "Pilih slot kosong pada kalender" }) as HTMLButtonElement).disabled).toBe(true);

    // Re-pick on Gedung G then switch date -> clears selections
    fireEvent.click(screen.getByRole("button", { name: "Pilih G.2.1 slot 1 (07.00 - 07.50 WIB)" }));
    expect(within(checkoutBar).getByRole("button", { name: "Tinjau (1)" })).toBeTruthy();
    const nextDate = addDaysToKey(toWibDateKey(new Date()), 15);
    fireEvent.click(screen.getByRole("button", { name: "Tanggal" }));
    const findDay = () => screen.getByRole("dialog").querySelector<HTMLElement>(`[data-day="${nextDate}"]`);
    if (!findDay()) fireEvent.click(screen.getByRole("button", { name: "Bulan berikutnya" }));
    fireEvent.click(findDay()!);
    expect((within(checkoutBar).getByRole("button", { name: "Pilih slot kosong pada kalender" }) as HTMLButtonElement).disabled).toBe(true);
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
    fireEvent.click(screen.getByRole("button", { name: "Tinjau (1)" }));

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

    expect(screen.queryByLabelText("Lokasi")).toBeNull();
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

    expect(screen.getByLabelText("Lokasi")).toBeTruthy();
    expect(screen.getByText("Pilih lokasi & tanggal")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Pilih H.5.1 slot 1 (07.00 - 07.50 WIB)" }));
    fireEvent.click(screen.getByRole("button", { name: "Tinjau (1)" }));

    const dialog = await waitFor(() => screen.getByRole("dialog", { name: "Detail Pemesanan" }));
    expect(within(dialog).queryByLabelText(/No HP/)).toBeNull();
    expect(within(dialog).queryByText(/Surat Peminjaman/)).toBeNull();
    expect(within(dialog).queryByRole("button", { name: "Simpan Draft" })).toBeNull();
    expect(within(dialog).getByLabelText(/Keperluan/)).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Pesan" })).toBeTruthy();
  });
});
