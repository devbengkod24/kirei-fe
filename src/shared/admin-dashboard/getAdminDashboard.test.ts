import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/data-mode/getDataMode", () => ({ getDataMode: async () => dataMode }));

let dataMode: "sample" | "empty" = "sample";

const { getAdminDashboard } = await import("./getAdminDashboard");

afterEach(() => {
  dataMode = "sample";
});

describe("getAdminDashboard", () => {
  it("loads room summaries, cross-faculty pending requests and the rooms in scope for building admins", async () => {
    const data = await getAdminDashboard({ buildingIds: ["gedung-h"] });
    expect(data.scopeLabel).toBe("Gedung H");
    expect(data.managedTypes).toEqual(["ruangan"]);
    expect(data.summaries).toHaveLength(1);
    expect(data.summaries[0].type).toBe("ruangan");
    expect(data.pendingRequests.some((req) => req.isCrossFaculty && req.buildingName === "Gedung H")).toBe(true);
    // The rooms Kosong sekarang counts from, limited to the admin's building.
    expect(data.rooms.length).toBe(data.summaries[0].totalUnits);
    expect(data.rooms.every((room) => data.buildingIds.includes(room.buildingId))).toBe(true);
  });

  it("loads GOR summaries, cross-faculty GOR requests and the GOR units for Admin GOR", async () => {
    const data = await getAdminDashboard({ buildingIds: ["gor-udinus"] });
    expect(data.scopeLabel).toBe("GOR Udinus");
    expect(data.managedTypes).toEqual(["gor"]);
    expect(data.summaries).toHaveLength(1);
    expect(data.summaries[0].type).toBe("gor");
    expect(data.pendingRequests.some((req) => req.isCrossFaculty)).toBe(true);
    expect(data.pendingRequests.every((req) => req.type === "gor")).toBe(true);
    expect(data.gorUnits).toEqual([{ name: "GOR Udinus", isActive: true }]);
  });

  it("supports mixed classroom building + GOR assignments and empty mode", async () => {
    dataMode = "empty";
    const data = await getAdminDashboard({ buildingIds: ["gedung-d", "gor-udinus"] });
    expect(data.scopeLabel).toBe("Gedung D, GOR Udinus");
    expect(data.managedTypes).toEqual(["ruangan", "gor"]);
    expect(data.summaries.map((item) => item.type)).toEqual(["ruangan", "gor"]);
    expect(data.live?.types).toEqual(["ruangan", "gor"]);
    expect(data.live?.gorNames).toEqual(["GOR Udinus"]);
    expect(data.live?.rooms.buildingNames).toEqual(["Gedung D"]);
  });
});
