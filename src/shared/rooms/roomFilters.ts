import type { Room, RoomType } from "@/types/room";

export type RoomStatusFilter = "semua" | "aktif" | "nonaktif";

export interface RoomFilters {
  buildingId: string;
  /** "semua" shows every floor of the building */
  floor: number | "semua";
  type: RoomType | "semua";
  status: RoomStatusFilter;
  /** matched against the room code, ignoring case and surrounding spaces */
  query: string;
}

/** Floor first, then the code in natural order, so H.5.2 comes before H.5.10. */
export function compareRooms(a: Pick<Room, "floor" | "code">, b: Pick<Room, "floor" | "code">) {
  return a.floor - b.floor || a.code.localeCompare(b.code, "id", { numeric: true, sensitivity: "base" });
}

export function matchesRoomFilters(room: Room, filters: RoomFilters) {
  const query = filters.query.trim().toLowerCase();
  return (
    room.buildingId === filters.buildingId &&
    (filters.floor === "semua" || room.floor === filters.floor) &&
    (filters.type === "semua" || room.type === filters.type) &&
    (filters.status === "semua" || room.isActive === (filters.status === "aktif")) &&
    (query === "" || room.code.toLowerCase().includes(query))
  );
}

/** Kelola Ruangan's table rows: the rooms that pass every filter, sorted. */
export function filterRooms(rooms: Room[], filters: RoomFilters) {
  return rooms.filter((room) => matchesRoomFilters(room, filters)).sort(compareRooms);
}

/**
 * The filters after saving `room`: each filter that would hide it is cleared,
 * and a single-floor filter follows the room to its floor.
 */
export function filtersShowing(room: Room, filters: RoomFilters): RoomFilters {
  return {
    buildingId: room.buildingId,
    floor: filters.floor === "semua" ? "semua" : room.floor,
    type: filters.type === "semua" || filters.type === room.type ? filters.type : "semua",
    status:
      filters.status === "semua" || room.isActive === (filters.status === "aktif") ? filters.status : "semua",
    query: room.code.toLowerCase().includes(filters.query.trim().toLowerCase()) ? filters.query : "",
  };
}
