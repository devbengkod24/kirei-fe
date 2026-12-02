import { z } from "zod";
import { buildingKindOf } from "@/shared/facilities/buildingKind";
import type { Building, BuildingKind, Floor } from "@/types/facility";
import type { Fakultas } from "@/types/fakultas";

const MAX_FLOOR_NUMBER = 20;

/** Parses comma-separated floor numbers (1..20), sorted and deduplicated; null when empty or invalid. */
export function parseFloorNumbers(raw: string): number[] | null {
  const tokens = raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (tokens.length === 0) return null;
  const numbers: number[] = [];
  for (const token of tokens) {
    if (!/^\d+$/.test(token)) return null;
    const parsed = Number(token);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_FLOOR_NUMBER) return null;
    numbers.push(parsed);
  }
  return Array.from(new Set(numbers)).sort((a, b) => a - b);
}

/** Formats floor numbers back to the form input string, e.g. "5, 6, 7". */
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
      floorsInput: z.string().trim(),
      lockedToUniversity: z.boolean(),
      isActive: z.boolean(),
    })
    .superRefine((values, ctx) => {
      if (values.kind === "gedung" && !parseFloorNumbers(values.floorsInput)) {
        ctx.addIssue({
          code: "custom",
          path: ["floorsInput"],
          message: "Tulis nomor lantai 1-20 dipisahkan koma, contoh: 1, 2, 3.",
        });
      }
    });
}

export type BuildingInput = z.input<ReturnType<typeof createBuildingSchema>>;
export type BuildingValues = z.output<ReturnType<typeof createBuildingSchema>>;

const DEFAULT_PLAN_WIDTH = 450;
const DEFAULT_PLAN_HEIGHT = 300;

/** Builds or updates a `Building`, preserving existing floor plans for unchanged floor numbers. */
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

  const floorNumbers = parseFloorNumbers(values.floorsInput) ?? [1];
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
