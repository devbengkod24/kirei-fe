import { connection } from "next/server";
import { MOCK_BUILDINGS } from "@/mocks/facilities";
import { matchesAdminScope, type AdminScope } from "@/shared/admin-scope";
import type { Building } from "@/types/facility";

/** Buildings and GOR in the scope; omitted/null buildingIds & fakultasId means all facilities. */
export async function getBuildings(scope: AdminScope): Promise<Building[]> {
  await connection();
  // TODO: replace with the orval client for buildings and floor plans (no-store, filtered by scope).
  return MOCK_BUILDINGS.filter((building) => matchesAdminScope(building, scope));
}
