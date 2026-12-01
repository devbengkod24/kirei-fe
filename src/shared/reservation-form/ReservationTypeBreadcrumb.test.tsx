// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReservationTypeBreadcrumb } from "./ReservationTypeBreadcrumb";

let currentPathname = "/reservasi/baru";

vi.mock("next/navigation", () => ({
  usePathname: () => currentPathname,
}));

afterEach(cleanup);

describe("ReservationTypeBreadcrumb", () => {
  it("renders two items on the type picker root path without a type link", () => {
    currentPathname = "/reservasi/baru";
    render(
      <ReservationTypeBreadcrumb
        rootHref="/dashboard"
        parentHref="/reservasi/baru"
        parentLabel="Buat Reservasi"
      />,
    );

    const nav = screen.getByRole("navigation", { name: "Lokasi halaman" });
    expect(within(nav).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/dashboard"]);
    expect(within(nav).getByText("Buat Reservasi").getAttribute("aria-current")).toBe("page");
  });

  it("appends the facility type label for borrower reservation forms", () => {
    currentPathname = "/reservasi/baru/ruangan";
    render(
      <ReservationTypeBreadcrumb
        rootHref="/dashboard"
        parentHref="/reservasi/baru"
        parentLabel="Buat Reservasi"
      />,
    );

    const nav = screen.getByRole("navigation", { name: "Lokasi halaman" });
    expect(within(nav).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/dashboard",
      "/reservasi/baru",
    ]);
    expect(within(nav).getByText("Ruangan").getAttribute("aria-current")).toBe("page");
  });

  it("works for admin internal reservation routes", () => {
    currentPathname = "/admin/reservasi-internal/kendaraan";
    render(
      <ReservationTypeBreadcrumb
        rootHref="/admin/dashboard"
        parentHref="/admin/reservasi-internal"
        parentLabel="Reservasi Internal"
      />,
    );

    const nav = screen.getByRole("navigation", { name: "Lokasi halaman" });
    expect(within(nav).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/admin/dashboard",
      "/admin/reservasi-internal",
    ]);
    expect(within(nav).getByText("Kendaraan").getAttribute("aria-current")).toBe("page");
  });
});
