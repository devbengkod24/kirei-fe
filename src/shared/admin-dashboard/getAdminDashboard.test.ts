import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/data-mode/getDataMode", () => ({ getDataMode: async () => dataMode }));

let dataMode: "sample" | "empty" = "sample";

const { getAdminDashboard } = await import("./getAdminDashboard");

afterEach(() => {
  dataMode = "sample";
});

describe("getAdminDashboard", () => {
  it("loads room summaries and cross-faculty pending requests for building admins", async () => {
    const data = await getAdminDashboard({ buildingIds: ["gedung-h"] });
    expect(data.scopeLabel).toBe("Gedung H");
    expect(data.managedTypes).toEqual(["ruangan"]);
    expect(data.summaries).toHaveLength(1);
    expect(data.summaries[0].type).toBe("ruangan");
    expect(data.crossFacultyPendingCount).toBeGreaterThan(0);
    expect(data.pendingRequests.some((req) => req.isCrossFaculty && req.buildingName === "Gedung H")).toBe(true);
  });

  it("loads GOR summaries and cross-faculty GOR requests for Admin GOR", async () => {
    const data = await getAdminDashboard({ buildingIds: ["gor-udinus"] });
    expect(data.scopeLabel).toBe("GOR Udinus");
    expect(data.managedTypes).toEqual(["gor"]);
    expect(data.summaries).toHaveLength(1);
    expect(data.summaries[0].type).toBe("gor");
    expect(data.crossFacultyPendingCount).toBeGreaterThan(0);
    expect(data.pendingRequests.every((req) => req.type === "gor")).toBe(true);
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
