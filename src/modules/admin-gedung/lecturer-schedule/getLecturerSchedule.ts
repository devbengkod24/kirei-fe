import { connection } from "next/server";
import { getDataMode } from "@/lib/data-mode/getDataMode";
import { MOCK_BUILDINGS } from "@/mocks/facilities";
import { getMockLecturerSchedule } from "@/mocks/lecturerSchedules";
import { matchesAdminScope, type AdminScope } from "@/shared/admin-scope";
import { isRoomBuilding } from "@/shared/facilities/buildingKind";
import type { LecturerSchedule } from "@/types/schedule";

export interface LecturerScheduleData {
  schedule: LecturerSchedule | null;
  /** Rooms on the managed buildings' floor plans, to check the CSV against. */
  roomCodes: string[];
}

export function facultyRoomCodes(fakultasId: string, scope?: AdminScope): string[] {
  const effectiveScope: AdminScope = scope ?? { fakultasId };
  return MOCK_BUILDINGS.filter((building) => isRoomBuilding(building) && matchesAdminScope(building, effectiveScope)).flatMap((building) =>
    building.floors.flatMap((floor) => floor.rooms.map((room) => room.code)),
  );
}

export async function getLecturerSchedule(fakultasId: string, scope?: AdminScope): Promise<LecturerScheduleData> {
  await connection();
  // TODO: replace with the orval clients for the building/faculty schedule and rooms (no-store).
  const seeded = (await getDataMode()) === "sample";
  return {
    schedule: seeded && fakultasId ? getMockLecturerSchedule(fakultasId) : null,
    roomCodes: facultyRoomCodes(fakultasId, scope),
  };
}
