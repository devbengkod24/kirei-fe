// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import type { Building, Room } from "@/types/room";
import { RoomManager } from "./RoomManager";

const BUILDINGS: Building[] = [{ id: "gedung-h", name: "Gedung H", fakultasId: "fik", floors: [5, 6] }];
const ROOMS: Room[] = [
  {
    id: "room-h-5-1",
    code: "H.5.1",
    type: "ruang_kelas",
    buildingId: "gedung-h",
    floor: 5,
    isActive: true,
    plan: null,
  },
];

const TWO_ROOMS: Room[] = [
  {
    id: "room-h-5-1",
    code: "H.5.1",
    type: "ruang_kelas",
    buildingId: "gedung-h",
    floor: 5,
    isActive: true,
    plan: null,
  },
  {
    id: "room-h-5-2",
    code: "H.5.2",
    type: "lab",
    buildingId: "gedung-h",
    floor: 5,
    isActive: false,
    plan: null,
  },
];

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

function openAddDialog() {
  fireEvent.click(screen.getByRole("button", { name: "Tambah Ruangan" }));
  return screen.getByRole("dialog", { name: "Tambah Ruangan" });
}

describe("RoomManager", () => {
  it("shows room details without a per-room QR button", () => {
    render(<RoomManager buildings={BUILDINGS} rooms={ROOMS} canChangeManager={false} canAddRoom />);

    expect(screen.getByRole("heading", { name: "Kelas H.5.1" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /QR/i })).toBeNull();
  });

  it("adds a room and selects it on its floor", async () => {
    render(<RoomManager buildings={BUILDINGS} rooms={ROOMS} canChangeManager={false} canAddRoom />);
    const dialog = openAddDialog();

    expect(within(dialog).queryByRole("combobox", { name: "Gedung" })).toBeNull();
    expect(within(dialog).getByText("Gedung H")).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText("Nama Ruangan"), { target: { value: " H.6.1 " } });
    fireEvent.change(within(dialog).getByLabelText("Tipe Ruangan"), { target: { value: "lab" } });
    fireEvent.change(within(dialog).getByLabelText("Lantai"), { target: { value: "6" } });
    fireEvent.click(within(dialog).getByRole("radio", { name: /Tidak Aktif/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Simpan" }));

    await waitFor(() => expect(screen.getByRole("heading", { name: "Lab H.6.1" })).toBeTruthy());
    expect(screen.getByRole("status").textContent).toBe("Lab H.6.1 ditambahkan.");
    expect(screen.getByRole("button", { name: /Lab H\.6\.1/, pressed: true })).toBeTruthy();
    expect(screen.queryByRole("dialog", { name: "Tambah Ruangan" })).toBeNull();
  });

  it("rejects an empty or taken room name and a missing type", () => {
    render(<RoomManager buildings={BUILDINGS} rooms={ROOMS} canChangeManager={false} canAddRoom />);
    const dialog = openAddDialog();
    const save = within(dialog).getByRole("button", { name: "Simpan" });

    fireEvent.click(save);
    expect(within(dialog).getByText("Nama ruangan wajib diisi.")).toBeTruthy();
    expect(within(dialog).getByText("Pilih tipe ruangan.")).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText("Nama Ruangan"), { target: { value: "H.5.1" } });
    fireEvent.click(save);
    expect(within(dialog).getByText("Ruangan H.5.1 sudah ada.")).toBeTruthy();
  });

  it("changes a room's type in the edit form", async () => {
    render(<RoomManager buildings={BUILDINGS} rooms={ROOMS} canChangeManager={false} canAddRoom />);
    fireEvent.change(screen.getByLabelText("Tipe"), { target: { value: "ruang_kelas" } });
    fireEvent.click(screen.getByRole("button", { name: "Edit Kelas H.5.1" }));
    const dialog = screen.getByRole("dialog", { name: "Edit Ruangan" });

    fireEvent.change(within(dialog).getByLabelText("Tipe Ruangan"), { target: { value: "meeting_room" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Simpan" }));

    await waitFor(() => expect(screen.getByRole("heading", { name: "Meeting H.5.1" })).toBeTruthy());
    expect(within(screen.getByRole("region", { name: "Detail ruangan" })).getByText("Meeting Room")).toBeTruthy();
    // the type filter is reset so the edited room stays in the list
    expect((screen.getByLabelText("Tipe") as HTMLSelectElement).value).toBe("semua");
  });

  it("moves a room to another floor in the edit form, but not to another building", async () => {
    render(<RoomManager buildings={BUILDINGS} rooms={ROOMS} canChangeManager={false} canAddRoom />);
    fireEvent.click(screen.getByRole("button", { name: "Edit Kelas H.5.1" }));
    const dialog = screen.getByRole("dialog", { name: "Edit Ruangan" });

    expect(within(dialog).queryByRole("combobox", { name: "Gedung" })).toBeNull();
    fireEvent.change(within(dialog).getByLabelText("Lantai"), { target: { value: "6" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Simpan" }));

    await waitFor(() => expect((screen.getByLabelText("Lantai") as HTMLSelectElement).value).toBe("6"));
    expect(screen.getByRole("heading", { name: "Kelas H.5.1" })).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "Detail ruangan" })).getByText("Lantai 6")).toBeTruthy();
  });

  it("hides Tambah Ruangan when canAddRoom is false", () => {
    render(<RoomManager buildings={BUILDINGS} rooms={ROOMS} canChangeManager canAddRoom={false} />);

    expect(screen.queryByRole("button", { name: "Tambah Ruangan" })).toBeNull();
    expect(screen.getByText("Dikelola oleh :")).toBeTruthy();
  });

  it("hides Dikelola oleh from admin gedung in the details and the edit form", () => {
    render(<RoomManager buildings={BUILDINGS} rooms={ROOMS} canChangeManager={false} canAddRoom />);

    expect(screen.queryByText(/Dikelola oleh/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Edit Kelas H.5.1" }));
    const dialog = screen.getByRole("dialog", { name: "Edit Ruangan" });
    expect(within(dialog).queryByText(/Dikelola oleh/)).toBeNull();
  });

  it("omits photo UI, Pilih banyak, and Ubah gambar for admin gedung while keeping two-column room selection", () => {
    render(<RoomManager buildings={BUILDINGS} rooms={TWO_ROOMS} canChangeManager={false} canAddRoom />);

    expect(screen.queryByRole("button", { name: /Pilih banyak/i })).toBeNull();
    expect(screen.queryByText("Ubah gambar")).toBeNull();

    const detail = screen.getByRole("region", { name: "Detail ruangan" });
    expect(within(detail).queryByRole("img", { name: /Foto/i })).toBeNull();
    expect(within(detail).queryByText("Foto default")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Lab H\.5\.2/ }));
    expect(screen.getByRole("button", { name: /Lab H\.5\.2/, pressed: true })).toBeTruthy();
    expect(within(detail).getByRole("heading", { name: "Lab H.5.2" })).toBeTruthy();
    expect(within(detail).getByRole("button", { name: "Edit Lab H.5.2" })).toBeTruthy();
    expect(within(detail).getByText("Laboratorium")).toBeTruthy();
    expect(within(detail).getByText("Lantai 5")).toBeTruthy();
    expect(within(detail).getByText("Gedung H")).toBeTruthy();
    expect(within(detail).getByText("Tidak Aktif")).toBeTruthy();
    expect(within(detail).queryByRole("img", { name: /Foto/i })).toBeNull();

    const addDialog = openAddDialog();
    expect(within(addDialog).queryByText("Foto Ruangan")).toBeNull();
    expect(within(addDialog).queryByText(/Unggah Foto|Ganti Foto|Hapus Foto/i)).toBeNull();
    expect(addDialog.querySelector('input[type="file"]')).toBeNull();
    fireEvent.click(within(addDialog).getByRole("button", { name: "Kembali" }));

    fireEvent.click(within(detail).getByRole("button", { name: "Edit Lab H.5.2" }));
    const editDialog = screen.getByRole("dialog", { name: "Edit Ruangan" });
    expect(within(editDialog).queryByText("Foto Ruangan")).toBeNull();
    expect(within(editDialog).queryByText(/Unggah Foto|Ganti Foto|Hapus Foto/i)).toBeNull();
    expect(editDialog.querySelector('input[type="file"]')).toBeNull();
  });

  it("omits photo UI and Ubah gambar for admin universitas while keeping room detail, manager edit, and bulk manager selection", async () => {
    render(<RoomManager buildings={BUILDINGS} rooms={TWO_ROOMS} canChangeManager canAddRoom={false} />);

    const detail = screen.getByRole("region", { name: "Detail ruangan" });
    expect(within(detail).queryByRole("img", { name: /Foto/i })).toBeNull();
    expect(within(detail).queryByText("Foto default")).toBeNull();
    expect(within(detail).getByText("Dikelola oleh :")).toBeTruthy();
    expect(within(detail).getByText("Admin Gedung H")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Lab H\.5\.2/ }));
    expect(within(detail).getByRole("heading", { name: "Lab H.5.2" })).toBeTruthy();
    expect(within(detail).queryByRole("img", { name: /Foto/i })).toBeNull();

    fireEvent.click(within(detail).getByRole("button", { name: "Edit Lab H.5.2" }));
    const editDialog = screen.getByRole("dialog", { name: "Edit Ruangan" });
    expect(within(editDialog).queryByText("Foto Ruangan")).toBeNull();
    expect(editDialog.querySelector('input[type="file"]')).toBeNull();
    expect(within(editDialog).getByLabelText("Dikelola oleh")).toBeTruthy();
    fireEvent.change(within(editDialog).getByLabelText("Dikelola oleh"), { target: { value: "universitas" } });
    fireEvent.click(within(editDialog).getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(within(detail).getByText("Admin Universitas")).toBeTruthy());
    expect(within(detail).queryByRole("img", { name: /Foto/i })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Pilih banyak" }));
    expect(screen.queryByText("Ubah gambar")).toBeNull();
    expect(document.querySelector('input[type="file"]')).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Kelas H\.5\.1/ }));
    fireEvent.change(screen.getByLabelText("Pengelola baru"), { target: { value: "universitas" } });
    fireEvent.click(screen.getByRole("button", { name: "Ganti pengelola" }));

    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("1 ruangan sekarang dikelola Admin Universitas."));

    fireEvent.click(screen.getByRole("button", { name: "Selesai memilih" }));
    expect(within(screen.getByRole("region", { name: "Detail ruangan" })).queryByRole("img", { name: /Foto/i })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Kelas H\.5\.1/ }));
    expect(within(screen.getByRole("region", { name: "Detail ruangan" })).getByText("Admin Universitas")).toBeTruthy();
  });

  it("shows empty floor/type filter state without photo UI", () => {
    render(<RoomManager buildings={BUILDINGS} rooms={TWO_ROOMS} canChangeManager={false} canAddRoom />);

    fireEvent.change(screen.getByLabelText("Tipe"), { target: { value: "auditorium" } });
    expect(screen.getByText(/Tidak ada ruangan aula \/ auditorium di Gedung H lantai 5\./i)).toBeTruthy();
    const detail = screen.getByRole("region", { name: "Detail ruangan" });
    expect(within(detail).getByText("Pilih ruangan untuk melihat detailnya.")).toBeTruthy();
    expect(within(detail).queryByRole("img", { name: /Foto/i })).toBeNull();
  });

  it("locks BIUM buildings (Gedung E) to Admin Universitas in detail, single edit, and bulk edit", async () => {
    const biumBuildings: Building[] = [
      ...BUILDINGS,
      { id: "gedung-e", name: "Gedung E", fakultasId: null, lockedToUniversity: true, floors: [2] },
    ];
    const biumRooms: Room[] = [
      ...ROOMS,
      {
        id: "room-e-2-1",
        code: "E.2.1",
        type: "ruang_kelas",
        buildingId: "gedung-e",
        floor: 2,
        isActive: true,
        plan: null,
        managedBy: "universitas",
      },
    ];
    render(<RoomManager buildings={biumBuildings} rooms={biumRooms} canChangeManager canAddRoom={false} />);

    fireEvent.change(screen.getByLabelText("Lokasi :"), { target: { value: "gedung-e" } });
    const detail = screen.getByRole("region", { name: "Detail ruangan" });
    expect(within(detail).getByText("Admin Universitas (BIUM)")).toBeTruthy();
    expect(within(detail).getByText(/Seluruh ruangan di gedung ini dikelola oleh Admin Universitas \(BIUM\)/)).toBeTruthy();

    fireEvent.click(within(detail).getByRole("button", { name: "Edit Kelas E.2.1" }));
    const editDialog = screen.getByRole("dialog", { name: "Edit Ruangan" });
    expect(within(editDialog).queryByLabelText("Dikelola oleh")).toBeNull();
    expect(within(editDialog).getByText("Admin Universitas (BIUM)")).toBeTruthy();
    fireEvent.click(within(editDialog).getByRole("button", { name: "Kembali" }));

    fireEvent.click(screen.getByRole("button", { name: "Pilih banyak" }));
    fireEvent.click(screen.getByRole("button", { name: /Kelas E\.2\.1/ }));
    const gedungOption = screen.getByRole("option", { name: "Admin gedung" }) as HTMLOptionElement;
    expect(gedungOption.disabled).toBe(true);
  });

  it("adds a room on an empty floor of a new building and sets Admin Universitas manager when allowed", () => {
    const withNewBuilding: Building[] = [
      ...BUILDINGS,
      { id: "gedung-baru", name: "Gedung Baru", fakultasId: "feb", floors: [1, 2, 3] },
    ];
    render(<RoomManager buildings={withNewBuilding} rooms={ROOMS} canChangeManager canAddRoom />);

    fireEvent.change(screen.getByLabelText("Lokasi :"), { target: { value: "gedung-baru" } });
    expect(screen.getByText(/Tidak ada ruangan di Gedung Baru lantai 1\./i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "+ Tambah Ruangan di Lantai 1" }));
    const dialog = screen.getByRole("dialog", { name: "Tambah Ruangan" });
    expect((within(dialog).getByLabelText("Lantai") as HTMLSelectElement).value).toBe("1");

    fireEvent.change(within(dialog).getByLabelText("Nama Ruangan"), { target: { value: "B.1.1" } });
    fireEvent.change(within(dialog).getByLabelText("Tipe Ruangan"), { target: { value: "meeting_room" } });
    fireEvent.change(within(dialog).getByLabelText("Dikelola oleh"), { target: { value: "universitas" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Simpan" }));

    expect(within(screen.getByRole("region", { name: "Daftar ruangan" })).getByRole("button", { name: /Meeting B\.1\.1/ })).toBeTruthy();
    const detail = screen.getByRole("region", { name: "Detail ruangan" });
    expect(within(detail).getByText("Admin Universitas")).toBeTruthy();
  });

  it("locks manager to Admin Universitas (BIUM) when adding a room in Gedung E", () => {
    const biumBuildings: Building[] = [
      { id: "gedung-e", name: "Gedung E", fakultasId: null, lockedToUniversity: true, floors: [2, 3] },
    ];
    render(<RoomManager buildings={biumBuildings} rooms={[]} canChangeManager canAddRoom />);

    fireEvent.click(screen.getByRole("button", { name: "+ Tambah Ruangan di Lantai 2" }));
    const dialog = screen.getByRole("dialog", { name: "Tambah Ruangan" });
    expect(within(dialog).queryByLabelText("Dikelola oleh")).toBeNull();
    expect(within(dialog).getByText("Admin Universitas (BIUM)")).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText("Nama Ruangan"), { target: { value: "E.2.9" } });
    fireEvent.change(within(dialog).getByLabelText("Tipe Ruangan"), { target: { value: "ruang_kelas" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Simpan" }));

    expect(within(screen.getByRole("region", { name: "Daftar ruangan" })).getByRole("button", { name: /Kelas E\.2\.9/ })).toBeTruthy();
    const detail = screen.getByRole("region", { name: "Detail ruangan" });
    expect(within(detail).getByText("Admin Universitas (BIUM)")).toBeTruthy();
  });
});
