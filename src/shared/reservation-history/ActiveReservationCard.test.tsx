// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { ReservationRecord } from "@/types/reservation";
import { ActiveReservationCard } from "./ActiveReservationCard";

afterEach(cleanup);

const room: ReservationRecord = {
  id: "res-1",
  type: "ruangan",
  status: "disetujui",
  startsAt: "2026-11-12T01:00:00.000Z",
  endsAt: "2026-11-12T03:00:00.000Z",
  bookerName: "Dr. Maria Lestari, M.Pd.",
  bookerEmail: "maria.lestari@dsn.dinus.ac.id",
  unitName: "H.5.1",
  purpose: "Rapat",
  cancellationReason: null,
  rejectionReason: null,
};

describe("ActiveReservationCard", () => {
  it("shows the date and time for a room", () => {
    render(<ActiveReservationCard reservation={room} />);
    expect(screen.getByText(/Kamis, 12 November 2026/)).toBeTruthy();
    expect(screen.getByText(/08\.00 - 10\.00 WIB/)).toBeTruthy();
  });

  it("shows only the day for a one-day vehicle trip", () => {
    // 00.00 WIB on the 12th to 00.00 WIB on the 13th
    const trip = { ...room, type: "kendaraan" as const, startsAt: "2026-11-11T17:00:00.000Z", endsAt: "2026-11-12T17:00:00.000Z" };
    render(<ActiveReservationCard reservation={trip} />);
    expect(screen.getByText("Kamis, 12 November 2026")).toBeTruthy();
    expect(screen.queryByText(/WIB/)).toBeNull();
  });

  it("shows the vehicle, destinations, and trip kind of a vehicle trip", () => {
    const trip: ReservationRecord = {
      ...room,
      type: "kendaraan",
      unitName: "Toyota Hiace, 2 unit",
      trip: {
        destination: "Kudus, Pati",
        participants: 25,
        destinations: ["Kudus", "Pati"],
        vehicle: { id: "vehicle-hiace", name: "Toyota Hiace", units: 2 },
        kind: "antar_jemput",
      },
    };
    render(<ActiveReservationCard reservation={trip} />);
    expect(screen.getByText("Toyota Hiace, 2 unit")).toBeTruthy();
    expect(screen.getByText("Kudus, Pati")).toBeTruthy();
    expect(screen.getByText("Antar jemput, 25 orang")).toBeTruthy();
  });

  it("names the borrowed unit for a room but not for the GOR", () => {
    render(<ActiveReservationCard reservation={room} />);
    const terms = () => screen.getAllByRole("term").map((term) => term.textContent);
    expect(terms()).toContain("Dipinjam");
    cleanup();

    render(<ActiveReservationCard reservation={{ ...room, type: "gor", unitName: "GOR Udinus" }} />);
    expect(terms()).not.toContain("Dipinjam");
    expect(screen.queryByText("GOR Udinus")).toBeNull();
  });

  it("shows the driver of an approved trip, or that none is assigned yet", () => {
    const trip: ReservationRecord = { ...room, type: "kendaraan", driver: { name: "Slamet Riyadi", phone: "081234500011" } };
    const { unmount } = render(<ActiveReservationCard reservation={trip} />);
    expect(screen.getByText("Slamet Riyadi")).toBeTruthy();
    expect(screen.getByRole("link", { name: "081234500011" }).getAttribute("href")).toBe("tel:081234500011");
    unmount();

    render(<ActiveReservationCard reservation={{ ...trip, driver: null }} />);
    expect(screen.getAllByText("Belum ditentukan")).toHaveLength(2);
  });

  it("shows the purpose and leaves out the type, which the tab already says", () => {
    render(<ActiveReservationCard reservation={room} />);
    expect(screen.getByText("Rapat")).toBeTruthy();
    expect(screen.queryByText("Tipe Reservasi")).toBeNull();
  });

  it("names the booker only when the list is not the viewer's own", () => {
    const { unmount } = render(<ActiveReservationCard reservation={room} />);
    expect(screen.getByText("maria.lestari@dsn.dinus.ac.id")).toBeTruthy();
    unmount();

    render(<ActiveReservationCard reservation={room} showBooker={false} />);
    expect(screen.queryByText("Nama Pemesan")).toBeNull();
    expect(screen.queryByText("maria.lestari@dsn.dinus.ac.id")).toBeNull();
  });

  it("lists each room with its time for a booking of several rooms", () => {
    const multi: ReservationRecord = {
      ...room,
      slots: [
        { roomName: "H.5.1", startsAt: "2026-11-12T01:00:00.000Z", endsAt: "2026-11-12T02:00:00.000Z" },
        { roomName: "H.5.2", startsAt: "2026-11-12T02:00:00.000Z", endsAt: "2026-11-12T03:00:00.000Z" },
      ],
    };
    render(<ActiveReservationCard reservation={multi} />);
    expect(screen.getByText("H.5.1")).toBeTruthy();
    expect(screen.getByText("(09.00 - 10.00 WIB)")).toBeTruthy();
  });

  it("shows no driver while the trip waits for approval", () => {
    render(<ActiveReservationCard reservation={{ ...room, type: "kendaraan", status: "menunggu_persetujuan", driver: null }} />);
    expect(screen.queryByText("Nama Sopir")).toBeNull();
  });
});
