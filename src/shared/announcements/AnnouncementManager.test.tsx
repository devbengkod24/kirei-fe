// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import type { Announcement } from "@/types/announcement";
import { AnnouncementManager } from "./AnnouncementManager";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false;
  };
});

const ANNOUNCEMENT: Announcement = {
  id: "ann-1",
  title: "Perbaikan AC lantai 5",
  category: "pemberitahuan",
  body: "AC lantai 5 diperbaiki hari ini.",
  authorName: "Admin FIK",
  publishedAt: "2026-11-04T01:00:00Z",
};

afterEach(cleanup);

// Only the admin pages pass canManage; Laravel still checks who may create one.
describe("AnnouncementManager", () => {
  it("lets an admin create announcements", () => {
    render(<AnnouncementManager announcements={[ANNOUNCEMENT]} loadedAt="2026-11-04T03:00:00Z" canManage authorName="Admin FIK" />);
    expect(screen.getByRole("button", { name: "Tambah Pengumuman" })).toBeTruthy();
  });

  it("shows borrowers the list without the create button", () => {
    render(<AnnouncementManager announcements={[ANNOUNCEMENT]} loadedAt="2026-11-04T03:00:00Z" />);
    expect(screen.getByText("Perbaikan AC lantai 5")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Tambah Pengumuman" })).toBeNull();
  });

  it("shows a dismissible Toast when an announcement is published", () => {
    render(<AnnouncementManager announcements={[ANNOUNCEMENT]} loadedAt="2026-11-04T03:00:00Z" canManage authorName="Admin FIK" />);

    fireEvent.click(screen.getByRole("button", { name: "Tambah Pengumuman" }));
    const dialog = screen.getByRole("dialog", { name: "Tambah Pengumuman" });
    fireEvent.change(within(dialog).getByLabelText("Tipe Pengumuman", { selector: "select" }), { target: { value: "pemberitahuan" } });
    fireEvent.change(within(dialog).getByLabelText("Judul Pengumuman"), { target: { value: "Jadwal Pemeliharaan" } });
    fireEvent.change(within(dialog).getByLabelText("Isi Pengumuman"), { target: { value: "Pemeliharaan dilakukan hari Jumat." } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Simpan" }));

    expect(screen.getByRole("status").textContent).toBe('Pengumuman "Jadwal Pemeliharaan" diterbitkan.');
    expect(screen.getByRole("status").closest("section")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tutup notifikasi" }));
    expect(screen.getByRole("status").textContent).toBe("");
    expect(screen.queryByRole("button", { name: "Tutup notifikasi" })).toBeNull();
  });
});
