import { z } from "zod";
import type { Room } from "@/types/room";

/** Rooms changed in Kelola Ruangan, by room id. The "empty" data mode keeps them in the browser. */
export const ROOM_EDITS_NAME = "room-edits";

const roomSchema = z.object({
  id: z.string(),
  code: z.string(),
  type: z.enum(["ruang_kelas", "lab", "meeting_room", "auditorium", "gallery"]),
  buildingId: z.string(),
  floor: z.number(),
  isActive: z.boolean(),
  plan: z.object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() }).nullable(),
  managedBy: z.enum(["gedung", "universitas"]).optional(),
});

export const roomEditsSchema: z.ZodType<Record<string, Room>> = z.record(z.string(), roomSchema);

/** Rooms added with Tambah Ruangan, until the API stores them. Later edits to them go in the room edits. */
export const ROOM_ADDITIONS_NAME = "room-additions";

export const roomAdditionsSchema: z.ZodType<Room[]> = z.array(roomSchema);

export const applyRoomEdits = (rooms: Room[], edits: Record<string, Room>) => rooms.map((room) => edits[room.id] ?? room);

/** Pilih banyak: the same change for every eligible chosen room, skipping BIUM-locked buildings when switching to building admin. */
export function editManyRooms(
  rooms: Room[],
  edits: Record<string, Room>,
  ids: ReadonlySet<string>,
  change: Partial<Pick<Room, "managedBy">>,
  lockedBuildingIds: ReadonlySet<string> = new Set(),
): Record<string, Room> {
  const next = { ...edits };
  for (const room of applyRoomEdits(rooms, edits)) {
    if (!ids.has(room.id)) continue;
    if (change.managedBy === "gedung" && lockedBuildingIds.has(room.buildingId)) continue;
    next[room.id] = { ...room, ...change };
  }
  return next;
}
