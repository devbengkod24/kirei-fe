// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { MOCK_BUILDINGS } from "@/mocks/facilities";
import { MOCK_FAKULTAS } from "@/mocks/fakultas";
import { MOCK_MANAGED_USERS } from "@/mocks/users";
import { UserManagement } from "./UserManagement";

const ADMIN_GEDUNG_USERS = MOCK_MANAGED_USERS.filter((user) => user.role === "admin_gedung");

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false;
  };
});

afterEach(cleanup);

describe("UserManagement (Admin Gedung tab)", () => {
  it("filters accounts by status from the Filter popover", () => {
    const users = [
      { ...ADMIN_GEDUNG_USERS[0], isActive: true },
      { ...ADMIN_GEDUNG_USERS[1], isActive: false },
    ];
    render(<UserManagement role="admin_gedung" users={users} fakultasOptions={MOCK_FAKULTAS} buildings={MOCK_BUILDINGS} />);
    const table = within(screen.getByRole("table"));
    expect(table.getAllByRole("row")).toHaveLength(3);

    fireEvent.click(screen.getByRole("button", { name: /^Filter/ }));
    const filter = within(screen.getByRole("dialog", { name: "Filter admin gedung" }));
    fireEvent.click(within(filter.getByRole("group", { name: "Status" })).getByRole("radio", { name: "Tidak aktif" }));
    fireEvent.click(filter.getByRole("button", { name: "Terapkan" }));

    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(2);
    expect(within(screen.getByRole("table")).getByText(users[1].email)).toBeTruthy();
  });

  it("adds an admin_gedung account with multi-building/GOR access and excludes BIUM-locked Gedung E", async () => {
    render(
      <UserManagement
        role="admin_gedung"
        users={ADMIN_GEDUNG_USERS}
        fakultasOptions={MOCK_FAKULTAS}
        buildings={MOCK_BUILDINGS}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Tambah Admin Gedung" }));
    const dialog = screen.getByRole("dialog", { name: "Tambah Admin Gedung" });

    // Gedung E is locked to BIUM, so it is excluded from the assignable checkboxes.
    expect(within(dialog).queryByLabelText(/Gedung E/)).toBeNull();
    expect(within(dialog).getByText(/Gedung E dikelola langsung oleh Admin Universitas \(BIUM\)/)).toBeTruthy();

    fireEvent.click(within(dialog).getByLabelText(/Gedung D/));
    fireEvent.click(within(dialog).getByLabelText(/GOR Udinus/));
    fireEvent.change(within(dialog).getByLabelText("Email"), { target: { value: "admin.d.gor@dinus.ac.id" } });
    fireEvent.change(within(dialog).getByLabelText("Kata sandi"), { target: { value: "rahasia123" } });
    fireEvent.change(within(dialog).getByLabelText("Konfirmasi kata sandi"), { target: { value: "rahasia123" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Tambah" }));

    await waitFor(() => expect(screen.getAllByText(/admin\.d\.gor/i).length).toBeGreaterThan(0));
    expect(screen.getByRole("status").textContent).toContain("Admin Gedung D & GOR Udinus ditambahkan");
    expect(screen.getByRole("status").closest("section")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tutup notifikasi" }));
    expect(screen.getByRole("status").textContent).toBe("");
    expect(screen.queryByRole("button", { name: "Tutup notifikasi" })).toBeNull();
  });

  it("updates building access in UserDetailDialog", async () => {
    render(
      <UserManagement
        role="admin_gedung"
        users={ADMIN_GEDUNG_USERS}
        fakultasOptions={MOCK_FAKULTAS}
        buildings={MOCK_BUILDINGS}
      />,
    );

    fireEvent.click(screen.getAllByRole("button", { name: "Lihat detail Admin GOR Udinus" })[0]);
    const dialog = screen.getByRole("dialog", { name: "Detail Admin Gedung" });

    fireEvent.click(within(dialog).getByLabelText(/Gedung I/));
    fireEvent.click(within(dialog).getByRole("button", { name: "Simpan" }));

    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Gedung I"));
    expect(screen.getByRole("status").closest("section")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tutup notifikasi" }));
    expect(screen.getByRole("status").textContent).toBe("");
  });
});
