import type { BuildingKind } from "@/types/facility";

/** Defaults missing kind values from older fixtures/API payloads to "gedung". */
export function buildingKindOf(building: { kind?: BuildingKind }): BuildingKind {
  return building.kind ?? "gedung";
}

export function isGorBuilding(building: { kind?: BuildingKind }): boolean {
  return buildingKindOf(building) === "gor";
}

export function isRoomBuilding(building: { kind?: BuildingKind }): boolean {
  return buildingKindOf(building) === "gedung";
}
