import type { BuildingKind } from "@/types/facility";
import type { CurrentUser } from "@/types/user";
import { isGorBuilding, isRoomBuilding } from "./facilities/buildingKind";

/**
 * Filter sent to the API for admin pages.
 * - Admin gedung passes assigned `buildingIds` (possibly empty);
 * - Admin universitas passes `buildingIds: null` (and optionally `fakultasId` to narrow rooms).
 * Laravel enforces the real limit.
 */
export interface AdminScope {
  buildingIds?: string[] | null;
  fakultasId?: string | null;
}

export const ALL_ADMIN_SCOPE: AdminScope = { buildingIds: null, fakultasId: null };

/** Builds an AdminScope from the signed-in admin user. */
export function adminScopeForUser(user: Pick<CurrentUser, "buildingIds" | "fakultasId">): AdminScope {
  if (Array.isArray(user.buildingIds)) {
    return { buildingIds: user.buildingIds, fakultasId: null };
  }
  return { buildingIds: null, fakultasId: user.fakultasId };
}

/** Whether a building matches the active AdminScope. */
export function matchesAdminScope(building: { id: string; fakultasId: string | null }, scope: AdminScope): boolean {
  if (scope.buildingIds != null) {
    return scope.buildingIds.includes(building.id);
  }
  if (scope.fakultasId != null) {
    return building.fakultasId === scope.fakultasId;
  }
  return true;
}

export function scopeBuildings<T extends { id: string; fakultasId: string | null }>(buildings: T[], scope: AdminScope): T[] {
  return buildings.filter((building) => matchesAdminScope(building, scope));
}

export function scopeHasGor<T extends { id: string; fakultasId: string | null; kind?: BuildingKind }>(
  buildings: T[],
  scope: AdminScope,
): boolean {
  return scopeBuildings(buildings, scope).some(isGorBuilding);
}

export function scopeHasRoomBuildings<T extends { id: string; fakultasId: string | null; kind?: BuildingKind }>(
  buildings: T[],
  scope: AdminScope,
): boolean {
  return scopeBuildings(buildings, scope).some(isRoomBuilding);
}
