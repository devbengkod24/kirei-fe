import type { Building, Room, RoomManagedBy, RoomType } from "@/types/room";

export const ROOM_TYPE_LABEL: Record<RoomType, string> = {
  ruang_kelas: "Ruang Kelas",
  lab: "Laboratorium",
  meeting_room: "Meeting Room",
  auditorium: "Aula / Auditorium",
  gallery: "Gallery",
};

/** Short prefix shown on room tiles, e.g. "Kelas H.5.1". */
export const ROOM_TYPE_PREFIX: Record<RoomType, string> = {
  ruang_kelas: "Kelas",
  lab: "Lab",
  meeting_room: "Meeting",
  auditorium: "Auditorium",
  gallery: "Gallery",
};

export function roomTitle(room: Pick<Room, "type" | "code">) {
  return `${ROOM_TYPE_PREFIX[room.type]} ${room.code}`;
}

export function isUniversityLockedBuilding(building: Pick<Building, "lockedToUniversity"> | undefined): boolean {
  return Boolean(building?.lockedToUniversity);
}

/**
 * BIUM-locked buildings (Gedung E) are always managed by Admin Universitas; otherwise rooms
 * default to the building's admin in faculty buildings and Admin Universitas in campus buildings.
 */
export function roomManagedBy(
  room: Pick<Room, "managedBy">,
  building: Pick<Building, "fakultasId" | "lockedToUniversity"> | undefined,
): RoomManagedBy {
  if (building?.lockedToUniversity) return "universitas";
  return room.managedBy ?? (building?.fakultasId ? "gedung" : "universitas");
}

/** e.g. "Admin Gedung H", "Admin Universitas", or "Admin Universitas (BIUM)". */
export function managedByLabel(managedBy: RoomManagedBy, buildingName: string, lockedToUniversity = false) {
  if (managedBy === "gedung") return `Admin ${buildingName}`;
  return lockedToUniversity ? "Admin Universitas (BIUM)" : "Admin Universitas";
}
