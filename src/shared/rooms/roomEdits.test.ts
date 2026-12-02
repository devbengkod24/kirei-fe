import { describe, expect, it } from "vitest";
import type { Room } from "@/types/room";
import { managedByLabel, roomManagedBy } from "./room-labels";
import { applyRoomEdits, editManyRooms } from "./roomEdits";

const room = (id: string, extra: Partial<Room> = {}): Room => ({
  id,
  code: id.toUpperCase(),
  type: "ruang_kelas",
  buildingId: "gedung-h",
  floor: 5,
  isActive: true,
  plan: null,
  ...extra,
});

describe("editManyRooms", () => {
  const rooms = [room("a"), room("b"), room("c")];

  it("changes only the chosen rooms", () => {
    const edits = editManyRooms(rooms, {}, new Set(["a", "c"]), { managedBy: "universitas" });
    expect(applyRoomEdits(rooms, edits).map((item) => item.managedBy)).toEqual(["universitas", undefined, "universitas"]);
  });

  it("keeps earlier edits of a room and adds the new change on top", () => {
    const earlier = { a: room("a", { code: "A-BARU", isActive: false }) };
    const edits = editManyRooms(rooms, earlier, new Set(["a"]), { managedBy: "universitas" });
    expect(edits.a).toMatchObject({ code: "A-BARU", isActive: false, managedBy: "universitas" });
  });

  it("skips BIUM-locked buildings when switching to gedung admin", () => {
    const gedungERoom = room("e1", { buildingId: "gedung-e", managedBy: "universitas" });
    const mixed = [...rooms, gedungERoom];
    const edits = editManyRooms(mixed, {}, new Set(["a", "e1"]), { managedBy: "gedung" }, new Set(["gedung-e"]));
    expect(edits.a?.managedBy).toBe("gedung");
    expect(edits.e1).toBeUndefined();
  });
});

describe("roomManagedBy", () => {
  it("defaults to the building admin in a faculty building and locks BIUM buildings to Admin Universitas", () => {
    expect(roomManagedBy(room("a"), { fakultasId: "fik" })).toBe("gedung");
    expect(roomManagedBy(room("a"), { fakultasId: null })).toBe("universitas");
    expect(roomManagedBy(room("a", { managedBy: "universitas" }), { fakultasId: "fik" })).toBe("universitas");
    expect(roomManagedBy(room("e1", { managedBy: "gedung" }), { fakultasId: null, lockedToUniversity: true })).toBe(
      "universitas",
    );
  });

  it("reads as the building's admin, Admin Universitas, or BIUM when locked", () => {
    expect(managedByLabel("gedung", "Gedung H")).toBe("Admin Gedung H");
    expect(managedByLabel("universitas", "Gedung H")).toBe("Admin Universitas");
    expect(managedByLabel("universitas", "Gedung E", true)).toBe("Admin Universitas (BIUM)");
  });
});
