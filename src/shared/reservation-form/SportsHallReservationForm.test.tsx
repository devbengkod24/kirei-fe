// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { addDaysToKey, formatDateLongWIB, toWibDateKey, wibToIso } from "@/lib/date";
import type { SportsHall, UnitBooking } from "@/types/facility";
import { SportsHallReservationForm } from "./SportsHallReservationForm";

const GOR_UDINUS: SportsHall = {
  id: "gor-udinus",
  name: "GOR Udinus",
  openTime: "08:00",
  closeTime: "12:00",
  slotMinutes: 60,
  activities: ["Basket", "Futsal", "Voli"],
};

const GOR_SATRIA: SportsHall = {
  id: "gor-satria",
  name: "GOR Satria",
  openTime: "08:00",
  closeTime: "12:00",
  slotMinutes: 60,
  activities: ["Badminton", "Futsal"],
};

// Always keep NOW and booking day relative to the real clock so Zod future/max-day validation passes any day.
const TODAY_KEY = toWibDateKey(new Date());
const NOW = wibToIso(TODAY_KEY, "07:00");
const TARGET_KEY = addDaysToKey(TODAY_KEY, 2);
const TARGET_LABEL = formatDateLongWIB(wibToIso(TARGET_KEY, "12:00"));

const BOOKINGS: UnitBooking[] = [
  {
    unitId: "gor-udinus",
    startsAt: wibToIso(TARGET_KEY, "08:00"),
    endsAt: wibToIso(TARGET_KEY, "09:00"),
  },
  {
    unitId: "gor-satria",
    startsAt: wibToIso(TARGET_KEY, "10:00"),
    endsAt: wibToIso(TARGET_KEY, "11:00"),
  },
];

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false;
  };
});

afterEach(cleanup);

describe("SportsHallReservationForm", () => {
  it("hides the GOR selector when only one GOR is available", () => {
    render(
      <SportsHallReservationForm
        hall={GOR_UDINUS}
        halls={[GOR_UDINUS]}
        bookings={BOOKINGS}
        now={NOW}
        requester={{ name: "UKM Basket", fakultasId: null }}
        links={{ history: "/ormawa/reservasi" }}
      />,
    );

    expect(screen.queryByLabelText("Lokasi GOR")).toBeNull();
    expect(screen.getByText("Pilih tanggal")).toBeTruthy();
    expect(screen.getByText("Lokasi GOR:")).toBeTruthy();
    expect(screen.getByText("GOR Udinus")).toBeTruthy();
  });

  it("lets borrowers switch between multiple GORs, filters slot availability per GOR, and resets picked slots", async () => {
    render(
      <SportsHallReservationForm
        hall={GOR_UDINUS}
        halls={[GOR_UDINUS, GOR_SATRIA]}
        bookings={BOOKINGS}
        now={NOW}
        mode="internal"
        requester={{ name: "Admin Universitas", fakultasId: null }}
        links={{ history: "/admin/riwayat" }}
      />,
    );

    // Date picks first available day (today); choose two days ahead where mock bookings sit.
    fireEvent.click(screen.getByRole("button", { name: TARGET_LABEL }));

    // Initially on GOR Udinus: 08.00-09.00 booked, 09.00-10.00 and 10.00-11.00 available.
    const slot8Udinus = screen.getByRole("button", { name: "08.00 sampai 09.00, Sudah dipesan" }) as HTMLButtonElement;
    expect(slot8Udinus.disabled).toBe(true);

    const slot9 = screen.getByRole("button", { name: "09.00 sampai 10.00, Tersedia" });
    fireEvent.click(slot9);
    expect(screen.getByRole("button", { name: "09.00 sampai 10.00, Dipilih" })).toBeTruthy();

    // Switch to GOR Satria: 08.00-09.00 is free, 10.00-11.00 is booked, previous slot selection cleared.
    expect(screen.getByText("Pilih GOR & tanggal")).toBeTruthy();
    const selector = screen.getByRole("combobox", { name: "Lokasi GOR" });
    expect(selector.textContent).toContain("GOR Udinus");
    fireEvent.click(selector);
    fireEvent.click(screen.getByRole("option", { name: "GOR Satria" }));

    expect(screen.queryByRole("button", { name: /Dipilih/ })).toBeNull();
    expect((screen.getByRole("button", { name: "10.00 sampai 11.00, Sudah dipesan" }) as HTMLButtonElement).disabled).toBe(true);
    const slot8Satria = screen.getByRole("button", { name: "08.00 sampai 09.00, Tersedia" });
    fireEvent.click(slot8Satria);

    fireEvent.click(screen.getByRole("button", { name: "Reservasi sekarang" }));

    const dialog = await screen.findByRole("dialog", { name: "Detail Pemesanan" });
    expect(within(dialog).getByText("GOR Satria")).toBeTruthy();
  });

  it("pages bookable dates one week at a time with left and right arrow buttons", () => {
    render(
      <SportsHallReservationForm
        hall={GOR_UDINUS}
        halls={[GOR_UDINUS]}
        bookings={BOOKINGS}
        now={NOW}
        mode="internal"
        requester={{ name: "Admin Universitas", fakultasId: null }}
        links={{ history: "/admin/riwayat" }}
      />,
    );

    const prevButton = screen.getByRole("button", { name: "Minggu sebelumnya" }) as HTMLButtonElement;
    const nextButton = screen.getByRole("button", { name: "Minggu berikutnya" }) as HTMLButtonElement;
    const weekTwoFirstDayLabel = formatDateLongWIB(wibToIso(addDaysToKey(TODAY_KEY, 7), "12:00"));
    const weekOneFirstDayLabel = formatDateLongWIB(wibToIso(TODAY_KEY, "12:00"));

    expect(prevButton.disabled).toBe(true);
    expect(nextButton.disabled).toBe(false);
    expect(screen.getByRole("button", { name: weekOneFirstDayLabel })).toBeTruthy();
    expect(screen.queryByRole("button", { name: weekTwoFirstDayLabel })).toBeNull();

    fireEvent.click(nextButton);
    expect(prevButton.disabled).toBe(false);
    expect(nextButton.disabled).toBe(true);
    expect(screen.getByRole("button", { name: weekTwoFirstDayLabel })).toBeTruthy();
    expect(screen.queryByRole("button", { name: weekOneFirstDayLabel })).toBeNull();

    fireEvent.click(prevButton);
    expect(prevButton.disabled).toBe(true);
    expect(screen.getByRole("button", { name: weekOneFirstDayLabel })).toBeTruthy();
  });
});
