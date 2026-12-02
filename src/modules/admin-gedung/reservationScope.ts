import { adminScopeForUser, type AdminScope } from "@/shared/admin-scope";
import { getBuildings } from "@/shared/facilities/getBuildings";
import { isGorBuilding, isRoomBuilding } from "@/shared/facilities/buildingKind";
import type { Building } from "@/types/facility";
import type { CurrentUser } from "@/types/user";

export type AdminGedungFacilityType = "ruangan" | "gor";

export interface AdminGedungFacilityView {
  scope: AdminScope;
  buildings: Building[];
  tipe: AdminGedungFacilityType;
  hasRooms: boolean;
  hasGor: boolean;
  hasSwitcher: boolean;
}

export function parseAdminGedungType(value: string | string[] | undefined): AdminGedungFacilityType | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === "ruangan" || raw === "gor") return raw;
  return null;
}

/** Resolves which facility type (ruangan vs GOR) an admin_gedung manages based on assigned buildings. */
export async function resolveAdminGedungFacilityView(
  user: Pick<CurrentUser, "buildingIds" | "fakultasId">,
  rawTypeParam?: string | string[],
): Promise<AdminGedungFacilityView> {
  const scope = adminScopeForUser(user);
  const buildings = await getBuildings(scope);
  const hasRooms = buildings.some(isRoomBuilding);
  const hasGor = buildings.some(isGorBuilding);
  const requested = parseAdminGedungType(rawTypeParam);

  let tipe: AdminGedungFacilityType = "ruangan";
  if (!hasRooms && hasGor) {
    tipe = "gor";
  } else if (hasRooms && hasGor) {
    tipe = requested ?? "ruangan";
  }

  return {
    scope,
    buildings,
    tipe,
    hasRooms,
    hasGor,
    hasSwitcher: hasRooms && hasGor,
  };
}
