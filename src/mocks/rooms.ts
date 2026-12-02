import { matchesAdminScope, type AdminScope } from "@/shared/admin-scope";
import type { Building, PlanRect, Room, RoomType } from "@/types/room";

export const MOCK_BUILDINGS: Building[] = [
  { id: "gedung-h", name: "Gedung H", kind: "gedung", fakultasId: "fik", isActive: true, floors: [5, 6, 7] },
  { id: "gedung-d", name: "Gedung D", kind: "gedung", fakultasId: "ft", isActive: true, floors: [2, 3] },
  { id: "gedung-i", name: "Gedung I", kind: "gedung", fakultasId: "fib", isActive: true, floors: [2, 3] },
  {
    id: "gedung-e",
    name: "Gedung E",
    kind: "gedung",
    fakultasId: null,
    lockedToUniversity: true,
    isActive: true,
    floors: [2, 3],
  },
  { id: "gedung-rektorat", name: "Gedung Rektorat", kind: "gedung", fakultasId: null, isActive: true, floors: [1] },
];

function room(
  code: string,
  type: RoomType,
  floor: number,
  plan: PlanRect,
  extra: Partial<Room> = {},
): Room {
  return {
    id: `room-${code.toLowerCase().replaceAll(".", "-")}`,
    code,
    type,
    buildingId: "gedung-h",
    floor,
    isActive: true,
    plan,
    ...extra,
  };
}

/** Classrooms in a 4-wide grid, like the floor plan in the mockup. */
function classroomRow(floor: number, numbers: number[], row: number) {
  return numbers.map((number, column) =>
    room(`H.${floor}.${number}`, "ruang_kelas", floor, { x: 2 + column * 24.5, y: 2 + row * 24.5, width: 23, height: 23 }),
  );
}

export const MOCK_ROOMS: Room[] = [
  ...classroomRow(5, [1, 2, 3, 4], 0),
  ...classroomRow(5, [5, 6, 7, 8], 1),
  ...classroomRow(5, [9, 10, 11, 12], 2),
  // Upper-floor meeting rooms & auditorium default to Admin Universitas, configurable in Kelola Ruangan.
  room("H.6.1", "meeting_room", 6, { x: 2, y: 2, width: 30, height: 30 }, { managedBy: "universitas" }),
  room("H.6.2", "meeting_room", 6, { x: 34, y: 2, width: 30, height: 30 }, { isActive: false, managedBy: "universitas" }),
  room("H.6.3", "gallery", 6, { x: 2, y: 40, width: 62, height: 40 }),
  room("H.7.1", "ruang_kelas", 7, { x: 2, y: 2, width: 12, height: 28 }),
  room("H.7.2", "ruang_kelas", 7, { x: 14, y: 2, width: 12, height: 28 }),
  room("H.7.3", "ruang_kelas", 7, { x: 26, y: 2, width: 12, height: 28 }),
  room("H.7.4", "ruang_kelas", 7, { x: 38, y: 2, width: 12, height: 28 }),
  room("H.7", "auditorium", 7, { x: 50, y: 2, width: 47, height: 70 }, { managedBy: "universitas" }),

  room("D.2.1", "ruang_kelas", 2, { x: 2, y: 2, width: 30, height: 28 }, { buildingId: "gedung-d" }),
  room("D.2.2", "lab", 2, { x: 35, y: 2, width: 35, height: 28 }, { buildingId: "gedung-d" }),
  room("D.3.1", "meeting_room", 3, { x: 2, y: 2, width: 40, height: 32 }, { buildingId: "gedung-d", managedBy: "universitas" }),

  room("I.2.1", "ruang_kelas", 2, { x: 2, y: 2, width: 30, height: 28 }, { buildingId: "gedung-i" }),
  room("I.2.2", "ruang_kelas", 2, { x: 35, y: 2, width: 30, height: 28 }, { buildingId: "gedung-i" }),
  room("I.3.1", "meeting_room", 3, { x: 2, y: 2, width: 40, height: 32 }, { buildingId: "gedung-i", managedBy: "universitas" }),

  // Seluruh Gedung E dikunci ke Admin Universitas (BIUM).
  room("E.2.1", "ruang_kelas", 2, { x: 2, y: 2, width: 30, height: 28 }, { buildingId: "gedung-e", managedBy: "universitas" }),
  room("E.2.2", "ruang_kelas", 2, { x: 34, y: 2, width: 30, height: 28 }, { buildingId: "gedung-e", managedBy: "universitas" }),
  room("E.2.3", "meeting_room", 2, { x: 66, y: 2, width: 28, height: 28 }, { buildingId: "gedung-e", managedBy: "universitas" }),
  room("E.2.4", "ruang_kelas", 2, { x: 2, y: 34, width: 40, height: 32 }, { buildingId: "gedung-e", managedBy: "universitas" }),

  room("R.1.1", "auditorium", 1, { x: 10, y: 10, width: 55, height: 65 }, { buildingId: "gedung-rektorat", managedBy: "universitas" }),
  room("R.1.2", "meeting_room", 1, { x: 70, y: 10, width: 25, height: 35 }, { buildingId: "gedung-rektorat", managedBy: "universitas" }),
];

/** Mock stand-in for the API's building/faculty filter; null buildingIds and null fakultasId mean every building. */
export function mockRoomsInScope(scope: AdminScope): Room[] {
  const buildingIds = new Set(MOCK_BUILDINGS.filter((building) => matchesAdminScope(building, scope)).map((building) => building.id));
  return MOCK_ROOMS.filter((item) => buildingIds.has(item.buildingId));
}
