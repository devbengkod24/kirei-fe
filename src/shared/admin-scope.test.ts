import { describe, expect, it } from "vitest";
import {
  ALL_ADMIN_SCOPE,
  adminScopeForUser,
  matchesAdminScope,
  scopeBuildings,
  scopeHasGor,
  scopeHasRoomBuildings,
} from "./admin-scope";

const BUILDINGS = [
  { id: "gedung-h", fakultasId: "fik", kind: "gedung" as const },
  { id: "gedung-d", fakultasId: "ft", kind: "gedung" as const },
  { id: "gedung-e", fakultasId: null, kind: "gedung" as const },
  { id: "gor-udinus", fakultasId: null, kind: "gor" as const },
];

describe("adminScopeForUser", () => {
  it("uses explicit buildingIds for admin_gedung when present", () => {
    expect(adminScopeForUser({ buildingIds: ["gedung-h"], fakultasId: "fik" })).toEqual({
      buildingIds: ["gedung-h"],
      fakultasId: null,
    });
    expect(adminScopeForUser({ buildingIds: ["gor-udinus"], fakultasId: null })).toEqual({
      buildingIds: ["gor-udinus"],
      fakultasId: null,
    });
    expect(adminScopeForUser({ buildingIds: [], fakultasId: "fik" })).toEqual({
      buildingIds: [],
      fakultasId: null,
    });
  });

  it("falls back to fakultasId when buildingIds is omitted", () => {
    expect(adminScopeForUser({ buildingIds: undefined, fakultasId: "fik" })).toEqual({
      buildingIds: null,
      fakultasId: "fik",
    });
  });
});

describe("matchesAdminScope", () => {
  it("matches all buildings for ALL_ADMIN_SCOPE", () => {
    expect(scopeBuildings(BUILDINGS, ALL_ADMIN_SCOPE)).toHaveLength(4);
  });

  it("matches exact buildingIds when provided", () => {
    expect(scopeBuildings(BUILDINGS, { buildingIds: ["gedung-h", "gor-udinus"] }).map((b) => b.id)).toEqual([
      "gedung-h",
      "gor-udinus",
    ]);
    expect(scopeBuildings(BUILDINGS, { buildingIds: [] })).toEqual([]);
    expect(matchesAdminScope(BUILDINGS[2], { buildingIds: ["gedung-h"] })).toBe(false);
  });

  it("narrows by fakultasId when buildingIds is null/undefined", () => {
    expect(scopeBuildings(BUILDINGS, { fakultasId: "ft" }).map((b) => b.id)).toEqual(["gedung-d"]);
  });

  it("detects GOR vs classroom buildings in scope", () => {
    const gorOnly = { buildingIds: ["gor-udinus"] };
    expect(scopeHasGor(BUILDINGS, gorOnly)).toBe(true);
    expect(scopeHasRoomBuildings(BUILDINGS, gorOnly)).toBe(false);

    const mixed = { buildingIds: ["gedung-h", "gor-udinus"] };
    expect(scopeHasGor(BUILDINGS, mixed)).toBe(true);
    expect(scopeHasRoomBuildings(BUILDINGS, mixed)).toBe(true);
  });
});
