export type RoomType = "ruang_kelas" | "lab" | "meeting_room" | "auditorium" | "gallery";

export interface Building {
  id: string;
  name: string;
  kind?: "gedung" | "gor";
  /** null for university buildings */
  fakultasId: string | null;
  /** True when every room in this building is locked to Admin Universitas (BIUM). */
  lockedToUniversity?: boolean;
  isActive?: boolean;
  floors: number[];
}

/** Position on the floor plan, in percent of the plan's width and height. */
export interface PlanRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Room {
  id: string;
  /** e.g. "H.5.1" */
  code: string;
  type: RoomType;
  buildingId: string;
  floor: number;
  isActive: boolean;
  /** null until the room is placed on the floor plan */
  plan: PlanRect | null;
  /** Who manages the room. Missing means the default: see `roomManagedBy`. */
  managedBy?: RoomManagedBy;
}

/** The admin of the room's own building, or admin universitas. */
export type RoomManagedBy = "gedung" | "universitas";
