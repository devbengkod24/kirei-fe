import { describe, expect, it } from "vitest";
import { MOCK_BUILDINGS } from "@/mocks/facilities";
import { MOCK_FAKULTAS } from "@/mocks/fakultas";
import {
  createBuildingSchema,
  formatFloorNumbers,
  parseFloorNumbers,
  searchBuildings,
  toManagedBuilding,
} from "./buildingSchema";

describe("parseFloorNumbers", () => {
  it("parses, deduplicates, and sorts comma-separated floor numbers", () => {
    expect(parseFloorNumbers(" 7, 5, 6, 5 ")).toEqual([5, 6, 7]);
    expect(parseFloorNumbers("1")).toEqual([1]);
    expect(parseFloorNumbers("")).toBeNull();
    expect(parseFloorNumbers("0, 2")).toBeNull();
    expect(parseFloorNumbers("21")).toBeNull();
    expect(parseFloorNumbers("lantai 5")).toBeNull();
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

  it("creates a new classroom building with requested floors", () => {
    const values = schema.parse({
      name: " Gedung B ",
      kind: "gedung",
      fakultasId: "fik",
      floorsInput: "3, 1, 2",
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
    expect(building.floors.map((f) => f.number)).toEqual([1, 2, 3]);
  });

  it("creates a new GOR without floors or BIUM lock", () => {
    const values = schema.parse({
      name: "GOR Badminton Baru",
      kind: "gor",
      fakultasId: "fik",
      floorsInput: "",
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
      floorsInput: "1, 2",
      lockedToUniversity: true,
      isActive: true,
    });
    const building = toManagedBuilding(values, null, MOCK_FAKULTAS, "gedung-bersama");
    expect(building.fakultasId).toBeNull();
    expect(building.fakultasName).toBeNull();
    expect(building.lockedToUniversity).toBe(true);
  });

  it("rejects duplicate names and invalid floors on buildings", () => {
    const bad = schema.safeParse({
      name: "gedung h",
      kind: "gedung",
      fakultasId: "",
      floorsInput: "abc",
      lockedToUniversity: false,
      isActive: true,
    });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      const paths = bad.error.issues.map((issue) => issue.path.join("."));
      expect(paths).toContain("name");
      expect(paths).toContain("floorsInput");
    }
  });

  it("preserves existing floor rooms when editing a building's floors", () => {
    const existing = MOCK_BUILDINGS[0];
    const editSchema = createBuildingSchema(MOCK_BUILDINGS, existing.id);
    const values = editSchema.parse({
      name: existing.name,
      kind: "gedung",
      fakultasId: existing.fakultasId ?? "",
      floorsInput: "5, 6, 7, 8",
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
