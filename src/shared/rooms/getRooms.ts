import { connection } from "next/server";
import { MOCK_BUILDINGS, mockRoomsInScope } from "@/mocks/rooms";
import { matchesAdminScope, type AdminScope } from "@/shared/admin-scope";
import { isRoomBuilding } from "@/shared/facilities/buildingKind";
import type { Building, Room } from "@/types/room";

export interface RoomsData {
  buildings: Building[];
  rooms: Room[];
}

export async function getRooms(scope: AdminScope): Promise<RoomsData> {
  await connection();
  // TODO: replace with the orval client for buildings and rooms (no-store, filtered by scope).
  const buildings = MOCK_BUILDINGS.filter((building) => isRoomBuilding(building) && matchesAdminScope(building, scope));
  const buildingIds = new Set(buildings.map((building) => building.id));
  const rooms = mockRoomsInScope(scope).filter((room) => buildingIds.has(room.buildingId));
  return { buildings, rooms };
}
