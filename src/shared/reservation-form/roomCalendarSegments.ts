import { SKS_SLOTS, type SksSlot } from "@/config/sks";
import { toWibTimeKey } from "@/lib/date";
import type { UnitBooking } from "@/types/facility";
import type { ClassSessionNumber, ClassTimeStatus } from "@/types/schedule";
import { roomBookingsOnDay } from "./availability";
import { MAX_ROOMS_PER_RESERVATION, MAX_SLOTS_PER_ROOM, type RoomSlotSelection } from "./schema";

export interface RoomSksBooking {
  startsAt: string;
  endsAt: string;
  start: string;
  end: string;
  label?: string;
  isLecture: boolean;
  courseCode?: string;
  courseName?: string;
  classGroup?: string;
  lecturerName?: string;
  sessionNumber?: ClassSessionNumber;
  classTimeStatus?: ClassTimeStatus;
  sksCount?: number;
  fakultasName?: string;
  studyProgram?: string;
  lecturerId?: string;
  lecturerPhone?: string;
  scheduleId?: string;
  bookerName?: string;
  purpose?: string;
}

export interface RoomSksCell {
  slot: SksSlot;
  booking: RoomSksBooking | null;
}

const overlaps = (startA: string, endA: string, startB: string, endB: string) => startA < endB && startB < endA;

/**
 * Maps a room's bookings on one WIB day onto the 15 official SKS slots (`07:00-21:00 WIB`),
 * preferring lecture labels when both exist in the same slot.
 */
export function buildRoomSksCells(roomId: string, bookings: UnitBooking[], dateKey: string): RoomSksCell[] {
  const dayBookings: RoomSksBooking[] = roomBookingsOnDay(roomId, bookings, dateKey)
    .map((booking) => ({
      startsAt: booking.startsAt,
      endsAt: booking.endsAt,
      start: toWibTimeKey(booking.startsAt),
      end: toWibTimeKey(booking.endsAt),
      label: booking.label,
      isLecture: Boolean(
        booking.courseCode || booking.courseName || booking.label?.toLowerCase().startsWith("jadwal kuliah"),
      ),
      courseCode: booking.courseCode,
      courseName: booking.courseName,
      classGroup: booking.classGroup,
      lecturerName: booking.lecturerName,
      sessionNumber: booking.sessionNumber,
      classTimeStatus: booking.classTimeStatus,
      sksCount: booking.sksCount,
      fakultasName: booking.fakultasName,
      studyProgram: booking.studyProgram,
      lecturerId: booking.lecturerId,
      lecturerPhone: booking.lecturerPhone,
      scheduleId: booking.scheduleId,
      bookerName: booking.bookerName,
      purpose: booking.purpose,
    }))
    .sort((a, b) => Number(b.isLecture) - Number(a.isLecture) || a.start.localeCompare(b.start));

  return SKS_SLOTS.map((slot) => ({
    slot,
    booking: dayBookings.find((item) => overlaps(item.start, item.end, slot.start, slot.end)) ?? null,
  }));
}

/** Whether a room's SKS slot overlaps the currently chosen `[startTime, endTime]` range. */
export function slotInChosenRange(slot: SksSlot, startTime: string, endTime: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime) || endTime <= startTime) {
    return false;
  }
  return overlaps(slot.start, slot.end, startTime, endTime);
}

/**
 * Computes the next `[startTime, endTime]` when the user clicks a free SKS slot:
 * - On another room (or when no valid current range fits), selects that single SKS slot.
 * - On the already-selected room, extends the range across contiguous free slots when clicking
 *   before or after the current range; otherwise resets to the clicked SKS slot.
 * - On a slot inside the current range, unselects it: the first or last slot shrinks the range from
 *   that end, a middle slot drops itself and the slots after it (a range has no holes), and the only
 *   chosen slot returns null, meaning the room is unselected.
 */
export function pickSksSlotRange(
  cells: readonly RoomSksCell[],
  clickedIndex: number,
  isSameSelectedRoom: boolean,
  currentStart: string,
  currentEnd: string,
): { startTime: string; endTime: string } | null {
  const clicked = cells[clickedIndex];
  if (!clicked) return { startTime: currentStart, endTime: currentEnd };

  const single = { startTime: clicked.slot.start, endTime: clicked.slot.end };
  if (!isSameSelectedRoom) return single;

  const validCurrent =
    /^\d{2}:\d{2}$/.test(currentStart) && /^\d{2}:\d{2}$/.test(currentEnd) && currentEnd > currentStart;
  if (!validCurrent) return single;

  const startIdx = cells.findIndex((cell) => cell.slot.start === currentStart);
  const endIdx = cells.findIndex((cell) => cell.slot.end === currentEnd);
  if (startIdx === -1 || endIdx === -1) return single;

  if (clickedIndex >= startIdx && clickedIndex <= endIdx) {
    if (startIdx === endIdx) return null;
    if (clickedIndex === startIdx) return { startTime: cells[startIdx + 1].slot.start, endTime: currentEnd };
    return { startTime: currentStart, endTime: cells[clickedIndex - 1].slot.end };
  }

  if (clickedIndex > endIdx) {
    const allFree = cells.slice(startIdx, clickedIndex + 1).every((cell) => cell.booking === null);
    if (allFree) return { startTime: currentStart, endTime: clicked.slot.end };
  }

  if (clickedIndex < startIdx) {
    const allFree = cells.slice(clickedIndex, endIdx + 1).every((cell) => cell.booking === null);
    if (allFree) return { startTime: clicked.slot.start, endTime: currentEnd };
  }

  return single;
}

function mergeTouchingRanges(roomId: string, ranges: RoomSlotSelection[]): RoomSlotSelection[] {
  const sorted = [...ranges].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const merged: RoomSlotSelection[] = [];
  for (const item of sorted) {
    const prev = merged[merged.length - 1];
    if (prev && prev.endTime === item.startTime) {
      merged[merged.length - 1] = { ...prev, endTime: item.endTime };
    } else {
      merged.push({ roomId, startTime: item.startTime, endTime: item.endTime });
    }
  }
  return merged;
}

function indicesToContiguousRanges(
  roomId: string,
  cells: readonly RoomSksCell[],
  indices: number[],
): RoomSlotSelection[] {
  if (indices.length === 0) return [];
  const ranges: RoomSlotSelection[] = [];
  let start = cells[indices[0]].slot.start;
  let end = cells[indices[0]].slot.end;
  for (let i = 1; i < indices.length; i++) {
    const curr = cells[indices[i]].slot;
    if (indices[i] === indices[i - 1] + 1 && end === curr.start) {
      end = curr.end;
    } else {
      ranges.push({ roomId, startTime: start, endTime: end });
      start = curr.start;
      end = curr.end;
    }
  }
  ranges.push({ roomId, startTime: start, endTime: end });
  return ranges;
}

/**
 * Toggles one free SKS cell on a room inside a multi-room / multi-slot selection list:
 * - Selecting an adjacent free slot merges contiguous slots on the same room (never across a campus break or booked cell).
 * - Selecting an already-picked slot removes only that slot (splitting when in the middle, unless splitting exceeds `maxSlotsPerRoom`).
 * - Enforces `maxRooms` distinct rooms and `maxSlotsPerRoom` separate time ranges per room.
 */
export function toggleRoomSlotSelection(
  selections: readonly RoomSlotSelection[],
  roomId: string,
  cells: readonly RoomSksCell[],
  clickedIndex: number,
  limits?: { maxRooms?: number; maxSlotsPerRoom?: number },
): { selections: RoomSlotSelection[]; error: string | null } {
  const maxRooms = limits?.maxRooms ?? MAX_ROOMS_PER_RESERVATION;
  const maxSlotsPerRoom = limits?.maxSlotsPerRoom ?? MAX_SLOTS_PER_ROOM;

  const clicked = cells[clickedIndex];
  if (!clicked || clicked.booking !== null) {
    return { selections: [...selections], error: null };
  }

  const others = selections.filter((item) => item.roomId !== roomId);
  const forRoom = selections
    .filter((item) => item.roomId === roomId)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const hitIndex = forRoom.findIndex((item) => slotInChosenRange(clicked.slot, item.startTime, item.endTime));
  if (hitIndex !== -1) {
    const hit = forRoom[hitIndex];
    const covered = cells
      .map((cell, idx) => (slotInChosenRange(cell.slot, hit.startTime, hit.endTime) ? idx : -1))
      .filter((idx) => idx !== -1 && idx !== clickedIndex);

    let splitRanges = indicesToContiguousRanges(roomId, cells, covered);
    if (forRoom.length - 1 + splitRanges.length > maxSlotsPerRoom) {
      splitRanges = indicesToContiguousRanges(
        roomId,
        cells,
        covered.filter((idx) => idx < clickedIndex),
      );
    }

    const nextForRoom = [
      ...forRoom.slice(0, hitIndex),
      ...splitRanges,
      ...forRoom.slice(hitIndex + 1),
    ].sort((a, b) => a.startTime.localeCompare(b.startTime));

    return { selections: [...others, ...nextForRoom], error: null };
  }

  if (forRoom.length === 0) {
    const distinctRooms = new Set(others.map((item) => item.roomId)).size;
    if (distinctRooms >= maxRooms) {
      return {
        selections: [...selections],
        error: `Maksimal ${maxRooms} ruangan dalam satu pengajuan.`,
      };
    }
  }

  const mergedForRoom = mergeTouchingRanges(roomId, [
    ...forRoom,
    { roomId, startTime: clicked.slot.start, endTime: clicked.slot.end },
  ]);

  if (mergedForRoom.length > maxSlotsPerRoom) {
    return {
      selections: [...selections],
      error: `Maksimal ${maxSlotsPerRoom} slot waktu per ruangan dalam satu pengajuan.`,
    };
  }

  return { selections: [...others, ...mergedForRoom], error: null };
}
