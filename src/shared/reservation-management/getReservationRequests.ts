import { connection } from "next/server";
import { getDataMode } from "@/lib/data-mode/getDataMode";
import { MOCK_BUILDINGS } from "@/mocks/facilities";
import { buildFacilityRequestsMock, buildReservationsMock } from "@/mocks/reservations";
import { mockRoomsInScope } from "@/mocks/rooms";
import { matchesAdminScope, type AdminScope } from "@/shared/admin-scope";
import { isGorBuilding, isRoomBuilding } from "@/shared/facilities/buildingKind";
import type { ReservationRequest, ReservationType } from "@/types/reservation";
import { requestsForTab, type ReservationTab } from "./requestTabs";

export type { ReservationTab } from "./requestTabs";

export interface ReservationCandidates {
  /** Every request of this type in the admin's scope, whatever its status. */
  reservations: ReservationRequest[];
  /** Room codes / GOR unit names in the scope, for requests created later in the browser; null for unscoped GOR/vehicles. */
  roomCodes: string[] | null;
  /** Buildings in the scope, so a unit added later still counts; empty for unscoped GOR/vehicles. */
  buildingNames: string[];
}

/**
 * Requests an admin may see, before splitting into tabs. Rooms and GOR assigned to an admin_gedung
 * are narrowed by `buildingIds` (including cross-faculty requests targeting their owned unit);
 * unscoped admin_universitas passes null `buildingIds`.
 */
export async function getReservationCandidates(
  scope: AdminScope,
  tipe: ReservationType = "ruangan",
): Promise<ReservationCandidates> {
  await connection();
  // TODO: replace with the orval client (no-store, filtered by scope, type, and tab).
  const now = new Date();
  // The "empty" data mode has no sample requests; the table lists what was made in the browser.
  const seeded = (await getDataMode()) === "sample";
  if (tipe === "kendaraan") {
    return {
      reservations: seeded ? buildFacilityRequestsMock(now).filter((reservation) => reservation.type === "kendaraan") : [],
      roomCodes: null,
      buildingNames: [],
    };
  }
  if (tipe === "gor") {
    if (scope.buildingIds != null) {
      const gorBuildings = MOCK_BUILDINGS.filter((building) => isGorBuilding(building) && matchesAdminScope(building, scope));
      const gorNames = new Set(gorBuildings.map((building) => building.name));
      const names = [...gorNames];
      return {
        reservations: seeded
          ? buildFacilityRequestsMock(now).filter(
              (reservation) =>
                reservation.type === "gor" && (gorNames.has(reservation.roomName) || gorNames.has(reservation.buildingName)),
            )
          : [],
        roomCodes: names,
        buildingNames: names,
      };
    }
    return {
      reservations: seeded ? buildFacilityRequestsMock(now).filter((reservation) => reservation.type === "gor") : [],
      roomCodes: null,
      buildingNames: [],
    };
  }
  const inScope = new Set(mockRoomsInScope(scope).map((room) => room.code));
  // Requests made in this browser come from the booking form's floor plans, which include extra rooms.
  const buildings = MOCK_BUILDINGS.filter((building) => isRoomBuilding(building) && matchesAdminScope(building, scope));
  return {
    reservations: seeded ? buildReservationsMock(now).filter((reservation) => inScope.has(reservation.roomName)) : [],
    roomCodes: buildings.flatMap((building) => building.floors.flatMap((floor) => floor.rooms.map((room) => room.code))),
    buildingNames: buildings.map((building) => building.name),
  };
}

/** Pending requests for "persetujuan", decided ones for "riwayat"; newest first in history. */
export async function getReservationRequests(
  scope: AdminScope,
  tab: ReservationTab,
  tipe: ReservationType = "ruangan",
): Promise<ReservationRequest[]> {
  const { reservations } = await getReservationCandidates(scope, tipe);
  return requestsForTab(reservations, tab);
}
