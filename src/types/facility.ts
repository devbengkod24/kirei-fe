// TODO: match these shapes to the Laravel OpenAPI spec once the facility endpoints exist.

import type { ClassSessionNumber, ClassTimeStatus } from "./schedule";

export type RoomCategory = "kelas" | "lab" | "meeting" | "auditorium" | "galeri";

export type BuildingKind = "gedung" | "gor";

export interface FloorPlanRoom {
  id: string;
  /** e.g. "H.5.1" */
  code: string;
  category: RoomCategory;
  /** Seats, set by admin gedung in Kelola Denah; null until filled in. */
  capacity: number | null;
  /** Position and size on the floor plan, in the floor's plan units. */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Floor {
  id: string;
  number: number;
  /** Size of the floor plan in plan units; rooms are placed relative to it. */
  planWidth: number;
  planHeight: number;
  rooms: FloorPlanRoom[];
}

export interface Building {
  id: string;
  name: string;
  /** "gedung" for classroom/office buildings, "gor" for sports halls. Defaults to "gedung". */
  kind?: BuildingKind;
  /** null for university buildings and GOR */
  fakultasId: string | null;
  fakultasName: string | null;
  /** True when all rooms inside are locked to Admin Universitas (BIUM), e.g. Gedung E. */
  lockedToUniversity?: boolean;
  /** Whether borrowers can reserve units in this building/GOR. Defaults to true. */
  isActive?: boolean;
  floors: Floor[];
}

/** The university sports hall. It has no faculty and is booked in fixed slots. */
export interface SportsHall {
  id: string;
  name: string;
  /** WIB wall-clock "HH:mm" */
  openTime: string;
  closeTime: string;
  slotMinutes: number;
  /** Activity types the hall can be booked for, e.g. "Badminton". */
  activities: string[];
}

/** A time range in which a unit (room, GOR) is already taken. */
export interface UnitBooking {
  unitId: string;
  /** ISO 8601 (UTC) */
  startsAt: string;
  /** ISO 8601 (UTC) */
  endsAt: string;
  /** Why the unit is taken, when it is not an ordinary reservation, e.g. a lecture from the schedule. */
  label?: string;
  /** Optional structured class metadata for Siadin / uploaded lecture schedules. */
  courseCode?: string;
  courseName?: string;
  classGroup?: string;
  lecturerName?: string;
  sessionNumber?: ClassSessionNumber;
  classTimeStatus?: ClassTimeStatus;
  sksCount?: number;
  fakultasName?: string;
  studyProgram?: string;
  /** Lecturer's NIDN, when known. */
  lecturerId?: string;
  lecturerPhone?: string;
  /** Lecture schedule id, distinct from the class code. */
  scheduleId?: string;
  /** Optional reservation metadata when occupied by a non-lecture reservation. */
  bookerName?: string;
  purpose?: string;
}

/**
 * A kind of campus vehicle and how many units the campus has of it. Borrowers ask for a trip;
 * the admin assigns one or more units, possibly several of the same kind.
 */
export interface Vehicle {
  id: string;
  name: string;
  /** Seats per unit, driver included. */
  capacity: number;
  /** Units the campus owns of this kind. */
  unitCount: number;
  isActive: boolean;
  /** Fewest passengers a request for this kind must list. */
  minPassengers?: number;
}
