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
  ...ROOMS,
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

// jsdom ignores the responsive classes, so both the desktop table and the mobile list render: query the table.
const table = () => within(screen.getByRole("table"));
const rowOf = (code: string) => within(table().getByRole("rowheader", { name: code }).closest("tr")!);
const columns = () => table().getAllByRole("columnheader").map((cell) => cell.textContent);

interface FilterChoice {
  gedung?: string;
  lantai?: string;
  tipe?: string;
  status?: string;
}

function openFilter() {
  fireEvent.click(screen.getByRole("button", { name: /^Filter/ }));
  return within(screen.getByRole("dialog", { name: "Filter ruangan" }));
}

/** Picks the choices in the Filter popover and applies them. */
function applyFilter(choice: FilterChoice) {
  const popover = openFilter();
  if (choice.gedung) fireEvent.change(popover.getByLabelText("Gedung", { selector: "select" }), { target: { value: choice.gedung } });
  const groups: [keyof FilterChoice, string][] = [["lantai", "Lantai"], ["tipe", "Tipe"], ["status", "Status"]];
  for (const [key, legend] of groups) {
    const label = choice[key];
    if (label) fireEvent.click(within(popover.getByRole("group", { name: legend })).getByRole("radio", { name: label }));
  }
  fireEvent.click(popover.getByRole("button", { name: "Terapkan" }));
}

/** The applied choice of one filter group, read from a freshly opened popover. */
function appliedFilter(legend: string) {
  const popover = openFilter();
  const checked = within(popover.getByRole("group", { name: legend }))
    .getAllByRole("radio")
    .find((radio) => (radio as HTMLInputElement).checked);
  const label = checked?.closest("label")?.textContent;
  fireEvent.click(popover.getByRole("button", { name: "Terapkan" }));
  return label;
}

function openAddDialog(name = "Tambah Ruangan") {
  fireEvent.click(screen.getByRole("button", { name }));
  return screen.getByRole("dialog", { name: "Tambah Ruangan" });
}

function openEditDialog(code: string) {
  fireEvent.click(rowOf(code).getByRole("button", { name: `Edit ${code}` }));
  return screen.getByRole("dialog", { name: "Edit Ruangan" });
}

describe("RoomManager", () => {
  it("lists rooms in a table for admin gedung, without manager or pick columns", () => {
    render(<RoomManager buildings={BUILDINGS} rooms={TWO_ROOMS} canChangeManager={false} canAddRoom />);

    expect(columns()).toEqual(["Kode", "Tipe", "Lantai", "Status", "Aksi"]);
    expect(rowOf("H.5.1").getByText("Ruang Kelas")).toBeTruthy();
    expect(rowOf("H.5.1").getByText("Aktif")).toBeTruthy();
    expect(rowOf("H.5.2").getByText("Laboratorium")).toBeTruthy();
    expect(rowOf("H.5.2").getByText("Tidak aktif")).toBeTruthy();
    expect(table().queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("button", { name: /Pilih banyak|QR/i })).toBeNull();
    expect(screen.getByRole("heading", { name: "Kelola Ruangan" })).toBeTruthy();
    // one building: nothing to pick
    expect(openFilter().queryByLabelText("Gedung")).toBeNull();
  });

  it("searches by code and filters by status", () => {
    render(<RoomManager buildings={BUILDINGS} rooms={TWO_ROOMS} canChangeManager={false} canAddRoom />);

    fireEvent.change(screen.getByLabelText("Cari kode ruangan"), { target: { value: "h.5.2" } });
    expect(table().queryByRole("rowheader", { name: "H.5.1" })).toBeNull();
    expect(table().getByRole("rowheader", { name: "H.5.2" })).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Cari kode ruangan"), { target: { value: "" } });
    applyFilter({ status: "Aktif" });
    expect(table().getAllByRole("rowheader").map((cell) => cell.textContent)).toEqual(["H.5.1"]);
    expect(screen.getByRole("button", { name: /^Filter/ }).textContent).toContain("aktif");

    applyFilter({ tipe: "Aula / Auditorium" });
    expect(screen.getByText("Tidak ada ruangan yang cocok dengan filter.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /\+ Tambah Ruangan/ })).toBeNull();
  });

  it("adds a room and clears the filters that would hide it", async () => {
    render(<RoomManager buildings={BUILDINGS} rooms={ROOMS} canChangeManager={false} canAddRoom />);
    applyFilter({ lantai: "5", status: "Aktif" });
    const dialog = openAddDialog();

    expect(within(dialog).queryByRole("combobox", { name: "Gedung" })).toBeNull();
    expect(within(dialog).getByText("Gedung H")).toBeTruthy();
    expect((within(dialog).getByLabelText("Lantai", { selector: "select" }) as HTMLSelectElement).value).toBe("5");
    fireEvent.change(within(dialog).getByLabelText("Nama Ruangan"), { target: { value: " H.6.1 " } });
    fireEvent.change(within(dialog).getByLabelText("Tipe Ruangan", { selector: "select" }), { target: { value: "lab" } });
    fireEvent.change(within(dialog).getByLabelText("Lantai", { selector: "select" }), { target: { value: "6" } });
    fireEvent.click(within(dialog).getByRole("radio", { name: /Tidak Aktif/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Simpan" }));

    await waitFor(() => expect(table().getByRole("rowheader", { name: "H.6.1" })).toBeTruthy());
    expect(screen.getByRole("status").textContent).toBe("Lab H.6.1 ditambahkan.");
    expect(appliedFilter("Lantai")).toBe("6");
    expect(appliedFilter("Status")).toBe("Semua");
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

  it("changes a room's type in the edit form and keeps it in the table", async () => {
    render(<RoomManager buildings={BUILDINGS} rooms={ROOMS} canChangeManager={false} canAddRoom />);
    applyFilter({ tipe: "Ruang Kelas" });
    const dialog = openEditDialog("H.5.1");

    fireEvent.change(within(dialog).getByLabelText("Tipe Ruangan", { selector: "select" }), { target: { value: "meeting_room" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Simpan" }));

    await waitFor(() => expect(rowOf("H.5.1").getByText("Meeting Room")).toBeTruthy());
    expect(screen.getByRole("status").textContent).toBe("Meeting H.5.1 disimpan.");
    expect(appliedFilter("Tipe")).toBe("Semua");
  });

  it("moves a room to another floor in the edit form, but not to another building", async () => {
    render(<RoomManager buildings={BUILDINGS} rooms={ROOMS} canChangeManager={false} canAddRoom />);
    applyFilter({ lantai: "5" });
    const dialog = openEditDialog("H.5.1");

    expect(within(dialog).queryByRole("combobox", { name: "Gedung" })).toBeNull();
    fireEvent.change(within(dialog).getByLabelText("Lantai", { selector: "select" }), { target: { value: "6" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Simpan" }));

    await waitFor(() => expect(rowOf("H.5.1").getByRole("cell", { name: "6" })).toBeTruthy());
    expect(appliedFilter("Lantai")).toBe("6");
    expect(rowOf("H.5.1").getByRole("cell", { name: "6" })).toBeTruthy();
  });

  it("hides Tambah Ruangan when canAddRoom is false", () => {
    render(<RoomManager buildings={BUILDINGS} rooms={ROOMS} canChangeManager canAddRoom={false} />);

    expect(screen.queryByRole("button", { name: "Tambah Ruangan" })).toBeNull();
  });

  it("hides the manager from admin gedung in the table and the edit form", () => {
    render(<RoomManager buildings={BUILDINGS} rooms={ROOMS} canChangeManager={false} canAddRoom />);

    expect(screen.queryByText(/Admin Gedung H|Dikelola oleh/)).toBeNull();
    const dialog = openEditDialog("H.5.1");
    expect(within(dialog).queryByText(/Dikelola oleh/)).toBeNull();
    expect(within(dialog).queryByText("Foto Ruangan")).toBeNull();
    expect(dialog.querySelector('input[type="file"]')).toBeNull();
  });

  it("lets admin universitas see and change managers, one room or several ticked at once", async () => {
    render(<RoomManager buildings={BUILDINGS} rooms={TWO_ROOMS} canChangeManager canAddRoom={false} />);

    expect(columns()).toEqual(["", "Kode", "Tipe", "Lantai", "Pengelola", "Status", "Aksi"]);
    expect(rowOf("H.5.2").getByText("Admin Gedung H")).toBeTruthy();

    const editDialog = openEditDialog("H.5.2");
    fireEvent.change(within(editDialog).getByLabelText("Dikelola oleh", { selector: "select" }), { target: { value: "universitas" } });
    fireEvent.click(within(editDialog).getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(rowOf("H.5.2").getByText("Admin Universitas")).toBeTruthy());

    expect(screen.queryByText(/ruangan dipilih/)).toBeNull();
    fireEvent.click(rowOf("H.5.1").getByRole("checkbox", { name: "Pilih H.5.1" }));
    expect(screen.getByText("1 ruangan dipilih")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Pengelola baru", { selector: "select" }), { target: { value: "universitas" } });
    fireEvent.click(screen.getByRole("button", { name: "Ganti pengelola" }));

    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("1 ruangan sekarang dikelola Admin Universitas."));
    expect(rowOf("H.5.1").getByText("Admin Universitas")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(screen.queryByText(/ruangan dipilih/)).toBeNull();
    expect((rowOf("H.5.1").getByRole("checkbox") as HTMLInputElement).checked).toBe(false);
  });

  it("ticks every room on the page from the header checkbox", () => {
    render(<RoomManager buildings={BUILDINGS} rooms={TWO_ROOMS} canChangeManager canAddRoom={false} />);
    const selectAll = table().getByRole("checkbox", { name: "Pilih semua ruangan di halaman ini" });

    fireEvent.click(selectAll);
    expect(screen.getByText("2 ruangan dipilih")).toBeTruthy();
    fireEvent.click(selectAll);
    expect(screen.queryByText(/ruangan dipilih/)).toBeNull();
  });

  it("locks BIUM buildings (Gedung E) to Admin Universitas in the table, single edit, and bulk edit", () => {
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

    applyFilter({ gedung: "gedung-e" });
    expect(columns()).toEqual(["", "Kode", "Gedung", "Tipe", "Lantai", "Pengelola", "Status", "Aksi"]);
    expect(rowOf("E.2.1").getByText("Gedung E")).toBeTruthy();
    expect(rowOf("E.2.1").getByText("Admin Universitas (BIUM)")).toBeTruthy();
    expect(screen.getByText("Seluruh ruangan di Gedung E dikelola oleh Admin Universitas (BIUM).")).toBeTruthy();

    const editDialog = openEditDialog("E.2.1");
    expect(within(editDialog).queryByLabelText("Dikelola oleh")).toBeNull();
    expect(within(editDialog).getByText("Admin Universitas (BIUM)")).toBeTruthy();
    fireEvent.click(within(editDialog).getByRole("button", { name: "Kembali" }));

    fireEvent.click(rowOf("E.2.1").getByRole("checkbox", { name: "Pilih E.2.1" }));
    const gedungOption = screen.getByRole("option", { name: "Admin gedung", hidden: true }) as HTMLOptionElement;
    expect(gedungOption.disabled).toBe(true);
  });

  it("adds a room on an empty floor of a new building and sets Admin Universitas manager when allowed", () => {
    const withNewBuilding: Building[] = [
      ...BUILDINGS,
      { id: "gedung-baru", name: "Gedung Baru", fakultasId: "feb", floors: [1, 2, 3] },
    ];
    render(<RoomManager buildings={withNewBuilding} rooms={ROOMS} canChangeManager canAddRoom />);

    applyFilter({ gedung: "gedung-baru" });
    expect(screen.getByText("Belum ada ruangan di Gedung Baru.")).toBeTruthy();
    applyFilter({ lantai: "2" });
    expect(screen.getByText("Belum ada ruangan di Gedung Baru lantai 2.")).toBeTruthy();

    const dialog = openAddDialog("+ Tambah Ruangan di Lantai 2");
    expect((within(dialog).getByLabelText("Lantai", { selector: "select" }) as HTMLSelectElement).value).toBe("2");
    fireEvent.change(within(dialog).getByLabelText("Nama Ruangan"), { target: { value: "B.2.1" } });
    fireEvent.change(within(dialog).getByLabelText("Tipe Ruangan", { selector: "select" }), { target: { value: "meeting_room" } });
    fireEvent.change(within(dialog).getByLabelText("Dikelola oleh", { selector: "select" }), { target: { value: "universitas" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Simpan" }));

    expect(rowOf("B.2.1").getByText("Meeting Room")).toBeTruthy();
    expect(rowOf("B.2.1").getByText("Admin Universitas")).toBeTruthy();
  });

  it("locks manager to Admin Universitas (BIUM) when adding a room in Gedung E", () => {
    const biumBuildings: Building[] = [
      { id: "gedung-e", name: "Gedung E", fakultasId: null, lockedToUniversity: true, floors: [2, 3] },
    ];
    render(<RoomManager buildings={biumBuildings} rooms={[]} canChangeManager canAddRoom />);

    const dialog = openAddDialog("+ Tambah Ruangan");
    expect(within(dialog).queryByLabelText("Dikelola oleh")).toBeNull();
    expect(within(dialog).getByText("Admin Universitas (BIUM)")).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText("Nama Ruangan"), { target: { value: "E.2.9" } });
    fireEvent.change(within(dialog).getByLabelText("Tipe Ruangan", { selector: "select" }), { target: { value: "ruang_kelas" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Simpan" }));

    expect(rowOf("E.2.9").getByText("Admin Universitas (BIUM)")).toBeTruthy();
  });
});
