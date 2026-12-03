import { describe, expect, it } from "vitest";
import type { UnitBooking } from "@/types/facility";
import {
  buildRoomSksCells,
  pickSksSlotRange,
  slotInChosenRange,
  toggleRoomSlotSelection,
} from "./roomCalendarSegments";

// 2026-11-26 in WIB: 07:00 WIB = 00:00Z
const wib = (time: string) => `2026-11-26T${String(Number(time.slice(0, 2)) - 7).padStart(2, "0")}:${time.slice(3)}:00.000Z`;

describe("buildRoomSksCells", () => {
  it("maps lecture schedules and reservations onto the 15 SKS slots", () => {
    const bookings: UnitBooking[] = [
      { unitId: "room-H.5.5", startsAt: wib("09:30"), endsAt: wib("12:00"), label: "jadwal kuliah Kecerdasan Buatan" },
      { unitId: "room-H.5.5", startsAt: wib("15:30"), endsAt: wib("17:10") },
      { unitId: "room-H.5.2", startsAt: wib("07:00"), endsAt: wib("08:40") },
    ];

    const cells = buildRoomSksCells("room-H.5.5", bookings, "2026-11-26");
    expect(cells).toHaveLength(15);
    expect(cells[2].booking).toBeNull();
    expect(cells[3].booking).toMatchObject({ isLecture: true, label: "jadwal kuliah Kecerdasan Buatan" });
    expect(cells[4].booking).toMatchObject({ isLecture: true });
    expect(cells[5].booking).toMatchObject({ isLecture: true });
    expect(cells[6].booking).toBeNull();
    expect(cells[9].booking).toMatchObject({ isLecture: false });
    expect(cells[10].booking).toMatchObject({ isLecture: false });
    expect(cells[11].booking).toBeNull();
  });
});

describe("pickSksSlotRange", () => {
  const bookings: UnitBooking[] = [
    { unitId: "room-H.5.1", startsAt: wib("09:30"), endsAt: wib("10:20"), label: "jadwal kuliah Basis Data" },
  ];
  const cells = buildRoomSksCells("room-H.5.1", bookings, "2026-11-26");

  it("picks a single SKS slot when switching rooms", () => {
    expect(pickSksSlotRange(cells, 0, false, "15:30", "17:10")).toEqual({
      startTime: "07:00",
      endTime: "07:50",
    });
  });

  it("extends across contiguous free SKS slots on the same room and resets when blocked", () => {
    // Extend slot 1 (07:00-07:50) to slot 3 (08:40-09:30): all free
    expect(pickSksSlotRange(cells, 2, true, "07:00", "07:50")).toEqual({
      startTime: "07:00",
      endTime: "09:30",
    });
    // Slot 4 (index 3, 09:30-10:20) is booked, so clicking slot 5 (index 4, 10:20-11:10) resets to slot 5
    expect(pickSksSlotRange(cells, 4, true, "07:00", "09:30")).toEqual({
      startTime: "10:20",
      endTime: "11:10",
    });
  });

  it("unselects the clicked slot inside the chosen range", () => {
    // Slots 6-7 (11:10-13:20, across the lunch break) chosen: clicking slot 6 keeps slot 7 only
    expect(pickSksSlotRange(cells, 5, true, "11:10", "13:20")).toEqual({ startTime: "12:30", endTime: "13:20" });
    // ...and clicking slot 7 keeps slot 6 only
    expect(pickSksSlotRange(cells, 6, true, "11:10", "13:20")).toEqual({ startTime: "11:10", endTime: "12:00" });
    // A middle slot cannot leave a hole, so it drops that slot and the ones after it
    expect(pickSksSlotRange(cells, 1, true, "07:00", "09:30")).toEqual({ startTime: "07:00", endTime: "07:50" });
    // The only chosen slot: nothing is left, the room is unselected
    expect(pickSksSlotRange(cells, 0, true, "07:00", "07:50")).toBeNull();
  });

  it("detects slots overlapping a chosen time range", () => {
    expect(slotInChosenRange(cells[0].slot, "07:00", "08:40")).toBe(true);
    expect(slotInChosenRange(cells[1].slot, "07:00", "08:40")).toBe(true);
    expect(slotInChosenRange(cells[2].slot, "07:00", "08:40")).toBe(false);
  });
});

describe("toggleRoomSlotSelection", () => {
  const bookings: UnitBooking[] = [
    { unitId: "room-H.5.1", startsAt: wib("09:30"), endsAt: wib("10:20"), label: "jadwal kuliah Basis Data" },
  ];
  const cells = buildRoomSksCells("room-H.5.1", bookings, "2026-11-26");

  it("merges contiguous slots on the same room, splits across breaks, and supports multiple rooms", () => {
    // Pick slot 1 (07:00-07:50) then slot 2 (07:50-08:40) on H.5.1 -> merges into 07:00-08:40
    const step1 = toggleRoomSlotSelection([], "room-H.5.1", cells, 0);
    expect(step1).toEqual({
      selections: [{ roomId: "room-H.5.1", startTime: "07:00", endTime: "07:50" }],
      error: null,
    });
    const step2 = toggleRoomSlotSelection(step1.selections, "room-H.5.1", cells, 1);
    expect(step2).toEqual({
      selections: [{ roomId: "room-H.5.1", startTime: "07:00", endTime: "08:40" }],
      error: null,
    });

    // Pick slot 7 (12:30-13:20) after lunch break -> stays separate slot on H.5.1
    const step3 = toggleRoomSlotSelection(step2.selections, "room-H.5.1", cells, 6);
    expect(step3.selections).toEqual([
      { roomId: "room-H.5.1", startTime: "07:00", endTime: "08:40" },
      { roomId: "room-H.5.1", startTime: "12:30", endTime: "13:20" },
    ]);

    // Add a second room
    const step4 = toggleRoomSlotSelection(step3.selections, "room-H.5.2", cells, 0);
    expect(step4.selections).toHaveLength(3);
    expect(step4.error).toBeNull();
  });

  it("unselects clicked cells cleanly and splits when clicking the middle of a range", () => {
    const initial = [
      { roomId: "room-H.5.1", startTime: "07:00", endTime: "09:30" }, // slots 1, 2, 3
    ];
    const afterMiddle = toggleRoomSlotSelection(initial, "room-H.5.1", cells, 1);
    expect(afterMiddle).toEqual({
      selections: [
        { roomId: "room-H.5.1", startTime: "07:00", endTime: "07:50" },
        { roomId: "room-H.5.1", startTime: "08:40", endTime: "09:30" },
      ],
      error: null,
    });

    const afterLast = toggleRoomSlotSelection(afterMiddle.selections, "room-H.5.1", cells, 2);
    expect(afterLast).toEqual({
      selections: [{ roomId: "room-H.5.1", startTime: "07:00", endTime: "07:50" }],
      error: null,
    });
  });

  it("enforces max rooms and max slots per room limits", () => {
    const fiveRooms = ["r1", "r2", "r3", "r4", "r5"].map((roomId) => ({
      roomId,
      startTime: "07:00",
      endTime: "07:50",
    }));
    const sixth = toggleRoomSlotSelection(fiveRooms, "r6", cells, 0);
    expect(sixth.error).toBe("Maksimal 5 ruangan dalam satu pengajuan.");
    expect(sixth.selections).toEqual(fiveRooms);

    const threeSlots = [
      { roomId: "room-H.5.1", startTime: "07:00", endTime: "07:50" },
      { roomId: "room-H.5.1", startTime: "08:40", endTime: "09:30" },
      { roomId: "room-H.5.1", startTime: "10:20", endTime: "11:10" },
    ];
    const fourthSlot = toggleRoomSlotSelection(threeSlots, "room-H.5.1", cells, 6);
    expect(fourthSlot.error).toBe("Maksimal 3 slot waktu per ruangan dalam satu pengajuan.");
    expect(fourthSlot.selections).toEqual(threeSlots);
  });
});
