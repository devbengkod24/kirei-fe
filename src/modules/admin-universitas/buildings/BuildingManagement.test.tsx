// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { MOCK_BUILDINGS } from "@/mocks/facilities";
import { MOCK_FAKULTAS } from "@/mocks/fakultas";
import { MOCK_MANAGED_USERS } from "@/mocks/users";
import { BuildingManagement } from "./BuildingManagement";

const ADMINS = MOCK_MANAGED_USERS.filter((user) => user.role === "admin_gedung");

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false;
  };
});

afterEach(cleanup);

describe("BuildingManagement", () => {
  it("lists buildings and GOR along with assigned admin emails and BIUM lock status", () => {
    render(<BuildingManagement buildings={MOCK_BUILDINGS} admins={ADMINS} fakultasOptions={MOCK_FAKULTAS} />);

    expect(screen.getAllByText("Gedung H").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Gedung D").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Gedung I").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Gedung E").length).toBeGreaterThan(0);
    expect(screen.getAllByText("GOR Udinus").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Admin Universitas (BIUM)").length).toBeGreaterThan(0);
    expect(screen.getAllByText("admin.gor@dinus.ac.id").length).toBeGreaterThan(0);
    expect(screen.queryByRole("link", { name: "Atur Admin Gedung" })).toBeNull();
  });

  it("filters facilities by type and adds a new building using the numeric floor count stepper", async () => {
    render(<BuildingManagement buildings={MOCK_BUILDINGS} admins={ADMINS} fakultasOptions={MOCK_FAKULTAS} />);

    fireEvent.click(screen.getByRole("button", { name: /^Filter/ }));
    const filter = within(screen.getByRole("dialog", { name: "Filter gedung" }));
    fireEvent.click(within(filter.getByRole("group", { name: "Jenis" })).getByRole("radio", { name: "GOR" }));
    fireEvent.click(filter.getByRole("button", { name: "Terapkan" }));
    expect(screen.getByRole("button", { name: /^Filter/ }).textContent).toContain("aktif");
    expect(screen.queryAllByText("Gedung H")).toHaveLength(0);
    expect(screen.getAllByText("GOR Udinus").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Tambah Gedung / GOR" }));
    const dialog = screen.getByRole("dialog", { name: "Tambah Gedung / GOR" });

    fireEvent.change(within(dialog).getByLabelText("Nama gedung"), { target: { value: "Gedung K" } });
    const floorInput = within(dialog).getByLabelText("Jumlah lantai") as HTMLInputElement;
    expect(floorInput.type).toBe("number");
    expect(floorInput.value).toBe("3");
    fireEvent.click(within(dialog).getByRole("button", { name: "Tambah jumlah lantai" }));
    expect(floorInput.value).toBe("4");
    expect(within(dialog).getByText("Membuat Lantai 1 sampai Lantai 4.")).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: "Tambah Fasilitas" }));

    await waitFor(() => expect(screen.getAllByText("Gedung K").length).toBeGreaterThan(0));
    expect(screen.getAllByText("4 lantai (1, 2, 3, 4)").length).toBeGreaterThan(0);
    expect(screen.getByRole("status").textContent).toContain("Gedung K (Gedung) ditambahkan");
    expect(screen.getByRole("status").closest("section")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tutup notifikasi" }));
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("adds a new GOR facility", async () => {
    render(<BuildingManagement buildings={MOCK_BUILDINGS} admins={ADMINS} fakultasOptions={MOCK_FAKULTAS} />);

    fireEvent.click(screen.getByRole("button", { name: "Tambah Gedung / GOR" }));
    const dialog = screen.getByRole("dialog", { name: "Tambah Gedung / GOR" });

    fireEvent.click(within(dialog).getByRole("radio", { name: /GOR/i }));
    fireEvent.change(within(dialog).getByLabelText("Nama GOR"), { target: { value: "GOR Futsal Selatan" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Tambah Fasilitas" }));

    await waitFor(() => expect(screen.getAllByText("GOR Futsal Selatan").length).toBeGreaterThan(0));
    expect(screen.getByRole("status").textContent).toContain("GOR Futsal Selatan (GOR) ditambahkan");
    expect(screen.getByRole("status").closest("section")).toBeNull();
    expect(screen.getByRole("button", { name: "Tutup notifikasi" })).toBeTruthy();
  });

  it("shows a dismissible Toast when editing an existing building", async () => {
    render(<BuildingManagement buildings={MOCK_BUILDINGS} admins={ADMINS} fakultasOptions={MOCK_FAKULTAS} />);

    fireEvent.click(screen.getAllByRole("button", { name: "Edit Gedung I" })[0]);
    const dialog = screen.getByRole("dialog", { name: "Edit Gedung I" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Simpan Perubahan" }));

    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Data Gedung I berhasil diperbarui."));
    expect(screen.getByRole("status").closest("section")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tutup notifikasi" }));
    expect(screen.getByRole("status").textContent).toBe("");
    expect(screen.queryByRole("button", { name: "Tutup notifikasi" })).toBeNull();
  });
});
