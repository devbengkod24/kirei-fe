import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/data-mode/getDataMode", () => ({ getDataMode: async () => dataMode }));

let dataMode: "sample" | "empty" = "sample";

const { getReservationCandidates, getReservationRequests } = await import("./getReservationRequests");

afterEach(() => {
  dataMode = "sample";
});

describe("getReservationCandidates", () => {
  it("has no sample requests in the empty data mode, but keeps the scope", async () => {
    dataMode = "empty";
    const rooms = await getReservationCandidates({ fakultasId: "fik" });
    expect(rooms.reservations).toEqual([]);
    expect(rooms.roomCodes).toContain("H.5.1");
    expect(rooms.buildingNames).toEqual(["Gedung H"]);
    expect((await getReservationCandidates({ fakultasId: null }, "gor")).reservations).toEqual([]);
  });

  it("scopes browser-made requests by every room the booking form offers", async () => {
    const fik = (await getReservationCandidates({ fakultasId: "fik" })).roomCodes;
    expect(fik).toEqual(expect.arrayContaining(["H.5.1", "H.5.13", "H.5.14", "H.7"]));
    expect(fik).not.toContain("E.2.1");
    expect(fik).not.toContain("R.1.1");

    const university = (await getReservationCandidates({ fakultasId: null })).roomCodes;
    expect(university).toEqual(expect.arrayContaining(["H.5.13", "E.2.1", "R.1.1"]));
  });
});

describe("getReservationRequests", () => {
  it("keeps rooms as the default type, for the admin fakultas pages", async () => {
    const rooms = await getReservationRequests({ fakultasId: "fik" }, "persetujuan");
    expect(rooms.length).toBeGreaterThan(0);
    expect(rooms.every((reservation) => reservation.type === "ruangan")).toBe(true);
  });

  it("returns only the requested type", async () => {
    for (const tipe of ["gor", "kendaraan"] as const) {
      const requests = await getReservationRequests({ fakultasId: null }, "riwayat", tipe);
      expect(requests.length).toBeGreaterThan(0);
      expect(requests.every((reservation) => reservation.type === tipe)).toBe(true);
    }
  });

  it("lets the faculty scope narrow rooms but not GOR or vehicles", async () => {
    // The sample rooms all belong to FIK.
    expect(await getReservationRequests({ fakultasId: "feb" }, "persetujuan", "ruangan")).toEqual([]);
    const gorAll = await getReservationRequests({ fakultasId: null }, "persetujuan", "gor");
    expect(await getReservationRequests({ fakultasId: "feb" }, "persetujuan", "gor")).toEqual(gorAll);
  });

  it("leaves pending vehicle requests without a vehicle", async () => {
    const pending = await getReservationRequests({ fakultasId: null }, "persetujuan", "kendaraan");
    expect(pending.every((reservation) => reservation.roomName === "" && reservation.trip)).toBe(true);
  });

  it("scopes rooms and GOR by buildingIds including cross-faculty requests for owned units", async () => {
    const gedungH = await getReservationCandidates({ buildingIds: ["gedung-h"] }, "ruangan");
    expect(gedungH.buildingNames).toEqual(["Gedung H"]);
    expect(gedungH.reservations.every((item) => item.buildingName === "Gedung H")).toBe(true);
    expect(gedungH.reservations.some((item) => item.isCrossFaculty)).toBe(true);

    const gorAdmin = await getReservationCandidates({ buildingIds: ["gor-udinus"] }, "gor");
    expect(gorAdmin.roomCodes).toEqual(["GOR Udinus"]);
    expect(gorAdmin.buildingNames).toEqual(["GOR Udinus"]);
    expect(gorAdmin.reservations.length).toBeGreaterThan(0);
    expect(gorAdmin.reservations.some((item) => item.isCrossFaculty)).toBe(true);
    expect(gorAdmin.reservations.every((item) => item.type === "gor")).toBe(true);

    const otherGorAdmin = await getReservationCandidates({ buildingIds: ["gedung-d"] }, "gor");
    expect(otherGorAdmin.reservations).toEqual([]);
  });
});
