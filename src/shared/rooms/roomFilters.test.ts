import { describe, expect, it } from "vitest";
import type { Room } from "@/types/room";
import { filterRooms, filtersShowing, type RoomFilters } from "./roomFilters";

function room(code: string, floor: number, overrides: Partial<Room> = {}): Room {
  return {
    id: `room-${code}`,
    code,
    type: "ruang_kelas",
    buildingId: "gedung-h",
    floor,
    isActive: true,
    plan: null,
    ...overrides,
  };
}

const ALL: RoomFilters = { buildingId: "gedung-h", floor: "semua", type: "semua", status: "semua", query: "" };

describe("filterRooms", () => {
  const rooms = [
    room("H.5.10", 5),
    room("H.5.2", 5, { type: "lab", isActive: false }),
    room("H.4.1", 4),
    room("H.5.1", 5),
    room("E.2.1", 2, { buildingId: "gedung-e" }),
  ];
  const codes = (filters: Partial<RoomFilters>) => filterRooms(rooms, { ...ALL, ...filters }).map((item) => item.code);

  it("keeps one building and sorts by floor, then the code in natural order", () => {
    expect(codes({})).toEqual(["H.4.1", "H.5.1", "H.5.2", "H.5.10"]);
  });

  it("filters by floor, type, status, and a case-insensitive code search", () => {
    expect(codes({ floor: 4 })).toEqual(["H.4.1"]);
    expect(codes({ type: "lab" })).toEqual(["H.5.2"]);
    expect(codes({ status: "nonaktif" })).toEqual(["H.5.2"]);
    expect(codes({ status: "aktif" })).toEqual(["H.4.1", "H.5.1", "H.5.10"]);
    expect(codes({ query: " h.5.1 " })).toEqual(["H.5.1", "H.5.10"]);
  });
});

describe("filtersShowing", () => {
  it("clears only the filters that would hide the saved room", () => {
    const filters: RoomFilters = { ...ALL, floor: 5, type: "lab", status: "aktif", query: "H.5" };
    expect(filtersShowing(room("H.6.1", 6, { type: "lab", isActive: false }), filters)).toEqual({
      buildingId: "gedung-h",
      floor: 6,
      type: "lab",
      status: "semua",
      query: "",
    });
    expect(filtersShowing(room("H.5.3", 5), { ...ALL, query: "H.5" })).toEqual({ ...ALL, query: "H.5" });
  });
});
