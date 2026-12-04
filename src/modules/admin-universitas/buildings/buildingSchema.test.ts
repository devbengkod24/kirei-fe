import { describe, expect, it } from "vitest";
import { MOCK_BUILDINGS } from "@/mocks/facilities";
import { MOCK_FAKULTAS } from "@/mocks/fakultas";
import {
  createBuildingSchema,
  floorCountFromFloors,
  floorNumbersFromCount,
  formatFloorNumbers,
  searchBuildings,
  toManagedBuilding,
} from "./buildingSchema";

describe("floor count helpers", () => {
  it("generates sequential floor numbers from numeric count", () => {
    expect(floorNumbersFromCount(4)).toEqual([1, 2, 3, 4]);
    expect(floorNumbersFromCount(1)).toEqual([1]);
    expect(floorCountFromFloors([{ number: 5 }, { number: 7 }])).toBe(7);
    expect(floorCountFromFloors([])).toBe(3);
  });

  it("formats floor numbers cleanly", () => {
    expect(
      formatFloorNumbers([
        { number: 7 },
        { number: 5 },
        { number: 6 },
      ]),
    ).toBe("5, 6, 7");
  });
});

describe("createBuildingSchema & toManagedBuilding", () => {
  const schema = createBuildingSchema(MOCK_BUILDINGS, null);

  it("creates a new classroom building with floors 1..N from numeric floorCount", () => {
    const values = schema.parse({
      name: " Gedung B ",
      kind: "gedung",
      fakultasId: "fik",
      floorCount: 4,
      lockedToUniversity: false,
      isActive: true,
    });
    const building = toManagedBuilding(values, null, MOCK_FAKULTAS, "gedung-b");
    expect(building).toMatchObject({
      id: "gedung-b",
      name: "Gedung B",
      kind: "gedung",
      fakultasId: "fik",
      fakultasName: "Fakultas Ilmu Komputer",
      lockedToUniversity: false,
      isActive: true,
    });
    expect(building.floors.map((f) => f.number)).toEqual([1, 2, 3, 4]);
  });

  it("creates a new GOR without floors or BIUM lock", () => {
    const values = schema.parse({
      name: "GOR Badminton Baru",
      kind: "gor",
      fakultasId: "fik",
      floorCount: 1,
      lockedToUniversity: true,
      isActive: true,
    });
    const gor = toManagedBuilding(values, null, MOCK_FAKULTAS, "gor-baru");
    expect(gor).toEqual({
      id: "gor-baru",
      name: "GOR Badminton Baru",
      kind: "gor",
      fakultasId: null,
      fakultasName: null,
      lockedToUniversity: false,
      isActive: true,
      floors: [],
    });
  });

  it("clears fakultasId when locked to BIUM (Admin Universitas)", () => {
    const values = schema.parse({
      name: "Gedung Bersama",
      kind: "gedung",
      fakultasId: "fik",
      floorCount: 2,
      lockedToUniversity: true,
      isActive: true,
    });
    const building = toManagedBuilding(values, null, MOCK_FAKULTAS, "gedung-bersama");
    expect(building.fakultasId).toBeNull();
    expect(building.fakultasName).toBeNull();
    expect(building.lockedToUniversity).toBe(true);
  });

  it("rejects duplicate names and out-of-range numeric floorCount on buildings", () => {
    const bad = schema.safeParse({
      name: "gedung h",
      kind: "gedung",
      fakultasId: "",
      floorCount: 0,
      lockedToUniversity: false,
      isActive: true,
    });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      const paths = bad.error.issues.map((issue) => issue.path.join("."));
      expect(paths).toContain("name");
      expect(paths).toContain("floorCount");
    }
    expect(
      schema.safeParse({
        name: "Gedung Valid",
        kind: "gedung",
        fakultasId: "",
        floorCount: 21,
        lockedToUniversity: false,
        isActive: true,
      }).success,
    ).toBe(false);
  });

  it("preserves existing floor rooms when editing a building floor count", () => {
    const existing = MOCK_BUILDINGS[0];
    const editSchema = createBuildingSchema(MOCK_BUILDINGS, existing.id);
    const values = editSchema.parse({
      name: existing.name,
      kind: "gedung",
      fakultasId: existing.fakultasId ?? "",
      floorCount: 8,
      lockedToUniversity: false,
      isActive: true,
    });
    const updated = toManagedBuilding(values, existing, MOCK_FAKULTAS, existing.id);
    expect(updated.floors.find((f) => f.number === 5)?.rooms.length).toBeGreaterThan(0);
    expect(updated.floors.find((f) => f.number === 8)?.rooms).toEqual([]);
  });
});

describe("searchBuildings", () => {
  it("matches by building name, kind, or assigned admin label", () => {
    const adminText = new Map([["gor-udinus", "admin.gor@dinus.ac.id Admin GOR Udinus"]]);
    expect(searchBuildings(MOCK_BUILDINGS, "admin.gor", adminText).map((b) => b.id)).toEqual(["gor-udinus"]);
    expect(searchBuildings(MOCK_BUILDINGS, "teknik").map((b) => b.id)).toEqual(["gedung-d"]);
  });
});
