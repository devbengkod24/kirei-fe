// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FloorPlanRoom, UnitBooking } from "@/types/facility";
import { RoomBookingCalendar } from "./RoomBookingCalendar";
import type { RoomSlotSelection } from "./schema";

// 2026-11-26 in WIB: 07:00 WIB = 00:00Z
const wib = (time: string) => `2026-11-26T${String(Number(time.slice(0, 2)) - 7).padStart(2, "0")}:${time.slice(3)}:00.000Z`;

const ROOMS: FloorPlanRoom[] = [
  { id: "room-h-5-1", code: "H.5.1", category: "kelas", capacity: 40, x: 0, y: 0, width: 1, height: 1 },
  { id: "room-h-5-5", code: "H.5.5", category: "kelas", capacity: 40, x: 0, y: 0, width: 1, height: 1 },
];

const BOOKINGS: UnitBooking[] = [
  {
    unitId: "room-h-5-5",
    startsAt: wib("09:30"),
    endsAt: wib("12:00"),
    label: "jadwal kuliah Kecerdasan Buatan",
    courseCode: "A11.54501",
    courseName: "Kecerdasan Buatan",
    classGroup: "A11.4501",
    sessionNumber: 1,
    classTimeStatus: "Pagi",
  },
];

afterEach(cleanup);

describe("RoomBookingCalendar", () => {
  it("renders 15 SKS columns with complete class schedule cards, sticky headers, and Detil button", () => {
    const onToggleSlot = vi.fn();
    const onInspect = vi.fn();

    render(
      <RoomBookingCalendar
        rooms={ROOMS}
        bookings={BOOKINGS}
        dateKey="2026-11-26"
        selections={[]}
        onToggleSlot={onToggleSlot}
        onInspect={onInspect}
      />,
    );

    const table = screen.getByRole("table");
    expect(table.className).toContain("border-separate");
    expect(screen.getByText("07.00 - 07.50")).toBeTruthy();
    expect(screen.getByText("12.30 - 13.20")).toBeTruthy();
    expect(screen.getByText("20.10 - 21.00")).toBeTruthy();
    expect(screen.queryByText("Denah")).toBeNull();

    // Sticky left room row header uses z-20 so cards never paint on top of the room code
    const h51Header = screen.getByRole("rowheader", { name: /H\.5\.1/ });
    expect(h51Header.className).toContain("sticky");
    expect(h51Header.className).toContain("left-0");
    expect(h51Header.className).toContain("z-20");

    // Clicking a free SKS slot delegates to onToggleSlot
    fireEvent.click(screen.getByRole("button", { name: /Pilih H\.5\.1 slot 1 \(07\.00 - 07\.50 WIB\)/ }));
    expect(onToggleSlot).toHaveBeenCalledWith(ROOMS[0], expect.any(Array), 0);

    // Booked lecture card displays course code, course name, class code, session, shift status, and Detil button
    expect(screen.getAllByText("A11.54501")).toHaveLength(3);
    expect(screen.getAllByText("Kecerdasan Buatan")).toHaveLength(3);
    expect(screen.getAllByText("A11.4501")).toHaveLength(3);
    expect(screen.getAllByText("Sesi 1")).toHaveLength(3);
    expect(screen.getAllByText("Pagi")).toHaveLength(3);
    expect(screen.getAllByRole("button", { name: /Detil/ })).toHaveLength(3);
    expect(screen.getAllByText("-").length).toBeGreaterThan(0);

    const lectureCard = screen.getAllByText("A11.54501")[0].closest("[title]")!;
    expect(lectureCard.className).toContain("text-left");
    expect(screen.getAllByText("A11.54501")[0].parentElement!.textContent).toBe("A11.54501Pagi");
    expect(screen.getAllByRole("button", { name: /Detil/ })[0].className).toContain("w-full");

    // Clicking Detil falls back to onInspect(room) when onInspectBooking is not supplied
    fireEvent.click(screen.getByRole("button", { name: /H\.5\.5 slot 4 \(09\.30 - 10\.20 WIB\) terpakai/ }));
    expect(onInspect).toHaveBeenCalledWith(ROOMS[1]);
  });

  it("calls onInspectBooking with slot and class metadata when Detil button is clicked", () => {
    const onInspect = vi.fn();
    const onInspectBooking = vi.fn();
    const eveningBookings: UnitBooking[] = [
      ...BOOKINGS,
      {
        unitId: "room-h-5-1",
        startsAt: wib("18:30"),
        endsAt: wib("20:10"),
        label: "jadwal kuliah Rekayasa Perangkat Lunak",
        courseCode: "A11.54601",
        courseName: "Rekayasa Perangkat Lunak",
        classGroup: "A11.4508",
        sessionNumber: 1,
        classTimeStatus: "Malam",
      },
    ];

    render(
      <RoomBookingCalendar
        rooms={ROOMS}
        bookings={eveningBookings}
        dateKey="2026-11-26"
        selections={[]}
        onToggleSlot={vi.fn()}
        onInspect={onInspect}
        onInspectBooking={onInspectBooking}
      />,
    );

    expect(screen.getAllByText("Malam")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: /H\.5\.1 slot 13 \(18\.30 - 19\.20 WIB\) terpakai/ }));
    expect(onInspectBooking).toHaveBeenCalledTimes(1);
    expect(onInspectBooking.mock.calls[0][0]).toMatchObject({
      room: ROOMS[0],
      slot: { slot: 13 },
      booking: { courseCode: "A11.54601", classGroup: "A11.4508", classTimeStatus: "Malam" },
    });
    expect(onInspect).not.toHaveBeenCalled();
  });

  it("highlights multiple rooms and slots from selections and supports clearing a room", () => {
    const onToggleSlot = vi.fn();
    const onClearRoom = vi.fn();
    const selections: RoomSlotSelection[] = [
      { roomId: "room-h-5-1", startTime: "07:00", endTime: "08:40" },
      { roomId: "room-h-5-5", startTime: "12:30", endTime: "13:20" },
    ];

    render(
      <RoomBookingCalendar
        rooms={ROOMS}
        bookings={BOOKINGS}
        dateKey="2026-11-26"
        selections={selections}
        onToggleSlot={onToggleSlot}
        onClearRoom={onClearRoom}
        onInspect={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: /Batalkan H\.5\.1 slot 1 / })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Batalkan H\.5\.1 slot 2 / })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Batalkan H\.5\.5 slot 7 / })).toBeTruthy();
    expect(screen.getAllByText("1 slot dipilih")).toHaveLength(2);

    const h51RowHeader = screen.getByRole("rowheader", { name: /H\.5\.1/ });
    fireEvent.click(h51RowHeader.querySelector("button")!);
    expect(onClearRoom).toHaveBeenCalledWith(ROOMS[0]);
  });
});
