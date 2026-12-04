import { z } from "zod";
import { buildingKindOf } from "@/shared/facilities/buildingKind";
import type { Building, BuildingKind, Floor } from "@/types/facility";
import type { Fakultas } from "@/types/fakultas";

export const MIN_FLOOR_COUNT = 1;
export const MAX_FLOOR_COUNT = 20;

/** Builds sequential floor numbers `1..count` from a numeric floor count. */
export function floorNumbersFromCount(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index + 1);
}

/** Derives editable numeric floor count from existing floors, falling back to 3. */
export function floorCountFromFloors(floors: Pick<Floor, "number">[]): number {
  if (floors.length === 0) return 3;
  return Math.min(MAX_FLOOR_COUNT, Math.max(MIN_FLOOR_COUNT, ...floors.map((floor) => floor.number)));
}

/** Formats floor numbers as a sorted comma-separated display string, e.g. "1, 2, 3, 4". */
export function formatFloorNumbers(floors: Pick<Floor, "number">[]): string {
  return floors.map((floor) => floor.number).sort((a, b) => a - b).join(", ");
}

/** Add or edit validation schema for Kelola Gedung (Gedung or GOR). */
export function createBuildingSchema(existing: Building[], editingId: string | null) {
  const taken = new Set(
    existing
      .filter((building) => building.id !== editingId)
      .map((building) => building.name.trim().toLowerCase()),
  );

  return z
    .object({
      name: z
        .string()
        .trim()
        .min(3, "Nama gedung atau GOR minimal 3 karakter.")
        .max(80, "Nama gedung atau GOR maksimal 80 karakter.")
        .refine((name) => !taken.has(name.toLowerCase()), "Nama gedung atau GOR sudah digunakan."),
      kind: z.enum(["gedung", "gor"]),
      fakultasId: z.string(),
      floorCount: z.number(),
      lockedToUniversity: z.boolean(),
      isActive: z.boolean(),
    })
    .superRefine((values, ctx) => {
      if (
        values.kind === "gedung" &&
        (!Number.isInteger(values.floorCount) || values.floorCount < MIN_FLOOR_COUNT || values.floorCount > MAX_FLOOR_COUNT)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["floorCount"],
          message: `Jumlah lantai harus antara ${MIN_FLOOR_COUNT} sampai ${MAX_FLOOR_COUNT}.`,
        });
      }
    });
}

export type BuildingInput = z.input<ReturnType<typeof createBuildingSchema>>;
export type BuildingValues = z.output<ReturnType<typeof createBuildingSchema>>;

const DEFAULT_PLAN_WIDTH = 450;
const DEFAULT_PLAN_HEIGHT = 300;

/** Builds or updates a `Building`, generating floors 1..N while keeping existing floor rooms intact. */
export function toManagedBuilding(
  values: BuildingValues,
  existingBuilding: Building | null,
  fakultasOptions: Fakultas[],
  id: string,
): Building {
  const kind: BuildingKind = values.kind;
  if (kind === "gor") {
    return {
      id,
      name: values.name,
      kind: "gor",
      fakultasId: null,
      fakultasName: null,
      lockedToUniversity: false,
      isActive: values.isActive,
      floors: [],
    };
  }

  const count = Number.isInteger(values.floorCount)
    ? Math.max(MIN_FLOOR_COUNT, Math.min(MAX_FLOOR_COUNT, values.floorCount))
    : MIN_FLOOR_COUNT;
  const floorNumbers = floorNumbersFromCount(count);
  const existingFloorsByNumber = new Map(existingBuilding?.floors.map((floor) => [floor.number, floor]) ?? []);
  const floors: Floor[] = floorNumbers.map(
    (number) =>
      existingFloorsByNumber.get(number) ?? {
        id: `${id}-${number}`,
        number,
        planWidth: DEFAULT_PLAN_WIDTH,
        planHeight: DEFAULT_PLAN_HEIGHT,
        rooms: [],
      },
  );

  const locked = values.lockedToUniversity;
  const fakultas = !locked && values.fakultasId ? fakultasOptions.find((item) => item.id === values.fakultasId) : undefined;

  return {
    id,
    name: values.name,
    kind: "gedung",
    fakultasId: fakultas?.id ?? null,
    fakultasName: fakultas?.name ?? null,
    lockedToUniversity: locked,
    isActive: values.isActive,
    floors,
  };
}

/** Case-insensitive search across building name, kind label, faculty name, and assigned admins. */
export function searchBuildings(
  buildings: Building[],
  query: string,
  adminTextByBuildingId: ReadonlyMap<string, string> = new Map(),
): Building[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return buildings;
  return buildings.filter((building) => {
    const kindLabel = buildingKindOf(building) === "gor" ? "gor olahraga" : "gedung";
    const admins = adminTextByBuildingId.get(building.id) ?? "";
    return [building.name, building.fakultasName ?? "", kindLabel, admins].some((field) =>
      field.toLowerCase().includes(needle),
    );
  });
}
