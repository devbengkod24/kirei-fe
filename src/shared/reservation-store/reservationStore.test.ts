import { describe, expect, it } from "vitest";
import type { ReservationRecord, ReservationRequest } from "@/types/reservation";
import {
  addMockReservation,
  assignVehicleCrew,
  approvedRoomBookings,
  decideMockReservation,
  heldBookings,
  MOCK_RESERVATIONS_KEY,
  mergeAdminRequests,
  mergeOwnHistory,
  parseState,
  readSnapshot,
  resetMockReservations,
  withDrivers,
  type MockReservation,
} from "./reservationStore";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

const SEEDED: ReservationRequest = {
  id: "res-seed-1",
  type: "ruangan",
  status: "menunggu_persetujuan",
  startsAt: "2026-11-20T02:00:00.000Z",
  endsAt: "2026-11-20T04:00:00.000Z",
  buildingName: "Gedung H",
  roomName: "H.5.2",
  borrowerName: "HMTI",
  borrowerDetail: "Organisasi",
  phone: null,
  purpose: "Rapat",
  letterFileName: null,
  letterUrl: null,
  rejectionReason: null,
};

const created = (overrides: Partial<MockReservation> = {}): MockReservation => ({
  ...SEEDED,
  id: "mock-1",
  roomName: "H.5.3",
  ownerId: "usr-ormawa",
  ownerEmail: "hmti@example.test",
  createdAt: "2026-11-11T03:00:00.000Z",
  ...overrides,
});

describe("mergeAdminRequests with buildings", () => {
  it("keeps a request for a room added later when its building is in scope", () => {
    const created: MockReservation = { ...SEEDED, id: "mock-new", roomName: "H.5.99", ownerId: "usr-1", ownerEmail: "a@b.c", createdAt: "2026-11-16T00:00:00.000Z" };
    const state = { created: [created], decisions: {} };
    expect(mergeAdminRequests([], state, "ruangan", ["H.5.1"])).toEqual([]);
    expect(mergeAdminRequests([], state, "ruangan", ["H.5.1"], ["Gedung H"]).map((item) => item.id)).toEqual(["mock-new"]);
    expect(mergeAdminRequests([], state, "ruangan", ["E.2.1"], ["Gedung E"])).toEqual([]);
  });
});

describe("reservation store", () => {
  it("reads missing or foreign data as an empty store", () => {
    expect(parseState(null)).toEqual({ created: [], decisions: {} });
    expect(parseState("not json")).toEqual({ created: [], decisions: {} });
    expect(parseState(JSON.stringify({ created: [{ id: 1 }], decisions: {} }))).toEqual({ created: [], decisions: {} });
  });

  it("keeps created requests and decisions under one key, and forgets both on reset", () => {
    const storage = memoryStorage();
    expect(addMockReservation(created(), storage)).toBe(true);
    expect(decideMockReservation("res-seed-1", { status: "ditolak", rejectionReason: "Bentrok" }, new Date(0), storage)).toBe(true);

    const state = parseState(storage.getItem(MOCK_RESERVATIONS_KEY));
    expect(state.created.map((reservation) => reservation.id)).toEqual(["mock-1"]);
    expect(state.decisions["res-seed-1"]).toEqual({ status: "ditolak", rejectionReason: "Bentrok", decidedAt: "1970-01-01T00:00:00.000Z" });

    expect(resetMockReservations(storage)).toBe(true);
    expect(readSnapshot(storage)).toBe("");
  });

  it("keeps the drivers and costs of a vehicle request, and reads older stores without them", () => {
    const storage = memoryStorage();
    expect(parseState(JSON.stringify({ created: [], decisions: {} })).assignments).toBeUndefined();

    const crew = { driverId: "staff-1", coDriverId: null, travelAllowance: 300000, fuelAndToll: 750000, driverFee: 400000 };
    expect(assignVehicleCrew("res-kendaraan-1", crew, storage)).toBe(true);
    expect(assignVehicleCrew("res-kendaraan-1", { ...crew, driverFee: 0 }, storage)).toBe(true);
    expect(parseState(storage.getItem(MOCK_RESERVATIONS_KEY)).assignments).toEqual({ "res-kendaraan-1": { ...crew, driverFee: 0 } });
    expect(assignVehicleCrew("res-kendaraan-1", crew, null)).toBe(false);
  });

  it("reports when the browser cannot store anything", () => {
    expect(addMockReservation(created(), null)).toBe(false);
    expect(resetMockReservations(null)).toBe(false);
  });

  it("reads vehicle requests stored before destinations, vehicle type, and trip kind existed", () => {
    const old = created({ id: "old-trip", type: "kendaraan", roomName: "", trip: { destination: "Kudus", participants: 8 } });
    const current = created({
      id: "new-trip",
      type: "kendaraan",
      roomName: "",
      trip: {
        destination: "Kudus, Pati",
        participants: 8,
        destinations: ["Kudus", "Pati"],
        vehicle: { id: "vehicle-bus", name: "Bus Udinus", units: 1 },
        kind: "antar_jemput",
      },
    });
    const state = parseState(JSON.stringify({ created: [old, current], decisions: {} }));
    expect(state.created.map((reservation) => reservation.trip)).toEqual([old.trip, current.trip]);
  });
});

describe("admin list", () => {
  it("adds this browser's requests only for the type and the rooms in scope", () => {
    const state = {
      created: [created(), created({ id: "mock-feb", roomName: "E.1" }), created({ id: "mock-gor", type: "gor", roomName: "GOR Udinus" })],
      decisions: {},
    };
    const ids = mergeAdminRequests([SEEDED], state, "ruangan", ["H.5.2", "H.5.3"]).map((reservation) => reservation.id);
    expect(ids).toEqual(["res-seed-1", "mock-1"]);
    expect(mergeAdminRequests([], state, "gor", null).map((reservation) => reservation.id)).toEqual(["mock-gor"]);
  });

  it("applies decisions to sample and created requests", () => {
    const state = {
      created: [created()],
      decisions: {
        "res-seed-1": { status: "disetujui" as const, rejectionReason: null, decidedAt: "" },
        "mock-1": { status: "ditolak" as const, rejectionReason: "Ruangan dipakai ujian.", decidedAt: "" },
      },
    };
    const [seed, mine] = mergeAdminRequests([SEEDED], state, "ruangan", null);
    expect(seed.status).toBe("disetujui");
    expect(mine).toMatchObject({ status: "ditolak", rejectionReason: "Ruangan dipakai ujian." });
  });
});

describe("borrower history", () => {
  const sample = { id: "res-history-1", type: "ruangan" } as ReservationRecord;

  it("adds only the borrower's own requests, with the admin's decision", () => {
    const state = {
      created: [created(), created({ id: "mock-other", ownerId: "usr-other" })],
      decisions: { "mock-1": { status: "ditolak" as const, rejectionReason: "Bentrok", decidedAt: "" } },
    };
    const records = mergeOwnHistory([sample], state, "ruangan", "usr-ormawa");
    expect(records.map((record) => record.id)).toEqual(["res-history-1", "mock-1"]);
    expect(records[1]).toMatchObject({
      status: "ditolak",
      rejectionReason: "Bentrok",
      unitName: "H.5.3",
      bookerEmail: "hmti@example.test",
    });
  });

  it("names an older vehicle trip by its destination", () => {
    const trip = created({ id: "mock-trip", type: "kendaraan", roomName: "", trip: { destination: "Kudus", participants: 8 } });
    const [record] = mergeOwnHistory([], { created: [trip], decisions: {} }, "kendaraan", "usr-ormawa");
    expect(record.unitName).toBe("Kendaraan ke Kudus");
  });

  it("names a vehicle trip by the vehicle and units, and keeps the trip details", () => {
    const details = {
      destination: "Kudus, Pati",
      participants: 50,
      destinations: ["Kudus", "Pati"],
      vehicle: { id: "vehicle-bus", name: "Bus Udinus", units: 2 },
      kind: "menginap" as const,
    };
    const trip = created({ id: "mock-trip", type: "kendaraan", roomName: "", trip: details });
    const [record] = mergeOwnHistory([], { created: [trip], decisions: {} }, "kendaraan", "usr-ormawa");
    expect(record).toMatchObject({ unitName: "Bus Udinus, 2 unit", trip: details });
  });
});

describe("drivers on the borrower's trips", () => {
  const trip = { id: "res-trip", type: "kendaraan" } as ReservationRecord;
  const room = { id: "res-room", type: "ruangan" } as ReservationRecord;
  const staff = [{ id: "staff-1", name: "Slamet Riyadi", phone: "081234500011" }];
  const assignment = { driverId: "staff-1", coDriverId: null, travelAllowance: 0, fuelAndToll: 0, driverFee: 0 };

  it("names the assigned driver on vehicle trips only", () => {
    const [withDriver, untouched] = withDrivers([trip, room], { "res-trip": assignment }, staff);
    expect(withDriver.driver).toEqual({ name: "Slamet Riyadi", phone: "081234500011" });
    expect(untouched).toBe(room);
  });

  it("leaves null while no driver is assigned or the driver is gone", () => {
    expect(withDrivers([trip], {}, staff)[0].driver).toBeNull();
    expect(withDrivers([trip], { "res-trip": { ...assignment, driverId: "staff-x" } }, staff)[0].driver).toBeNull();
  });
});

describe("operator timeline", () => {
  // SEEDED starts on 20 Nov 2026, 09.00 WIB
  const day = "2026-11-20";
  const rooms = ["H.5.2", "H.5.3"];

  it("shows approved room bookings on the floor for that day", () => {
    const state = {
      created: [
        created({ id: "internal", status: "disetujui", roomName: "H.5.2", purpose: "Rapat pimpinan" }),
        created({ id: "approved-later" }),
        created({ id: "pending", roomName: "H.5.2" }),
        created({ id: "rejected" }),
        created({ id: "other-floor", status: "disetujui", roomName: "H.6.1" }),
        created({ id: "other-day", status: "disetujui", startsAt: "2026-11-21T02:00:00.000Z" }),
        created({ id: "gor", status: "disetujui", type: "gor", roomName: "H.5.3" }),
      ],
      decisions: {
        "approved-later": { status: "disetujui" as const, rejectionReason: null, decidedAt: "" },
        rejected: { status: "ditolak" as const, rejectionReason: "Bentrok", decidedAt: "" },
      },
    };
    const bookings = approvedRoomBookings(state, rooms, day);
    expect(bookings.map((booking) => booking.id)).toEqual(["internal", "approved-later"]);
    expect(bookings[0]).toMatchObject({ unitName: "H.5.2", bookerName: "HMTI", purpose: "Rapat pimpinan", status: "disetujui" });
  });
});

describe("booking form availability", () => {
  const roomIds = new Map([
    ["H.5.2", "room-h52"],
    ["H.5.3", "room-h53"],
  ]);

  it("locks the slot of pending and approved requests, not rejected ones", () => {
    const state = {
      created: [
        created({ id: "pending" }),
        created({ id: "internal", status: "disetujui", roomName: "H.5.2" }),
        created({ id: "rejected" }),
        created({ id: "elsewhere", roomName: "D.2.1" }),
        created({ id: "gor", type: "gor", roomName: "H.5.3" }),
      ],
      decisions: { rejected: { status: "ditolak" as const, rejectionReason: "Bentrok", decidedAt: "" } },
    };
    expect(heldBookings(state, "ruangan", roomIds)).toEqual([
      { unitId: "room-h53", startsAt: SEEDED.startsAt, endsAt: SEEDED.endsAt },
      { unitId: "room-h52", startsAt: SEEDED.startsAt, endsAt: SEEDED.endsAt },
    ]);
  });

  it("maps a GOR request by the hall name", () => {
    const state = { created: [created({ type: "gor", roomName: "GOR Udinus" })], decisions: {} };
    expect(heldBookings(state, "gor", new Map([["GOR Udinus", "hall-1"]]))).toEqual([
      { unitId: "hall-1", startsAt: SEEDED.startsAt, endsAt: SEEDED.endsAt },
    ]);
  });

  it("handles multi-slot room bookings across admin scope, heldBookings, operator timeline, and borrower history", () => {
    const slots = [
      { roomName: "H.5.2", startsAt: "2026-11-20T00:00:00.000Z", endsAt: "2026-11-20T01:40:00.000Z" },
      { roomName: "H.5.3", startsAt: "2026-11-20T03:00:00.000Z", endsAt: "2026-11-20T04:40:00.000Z" },
    ];
    const multi = created({
      id: "mock-multi",
      roomName: "H.5.2, H.5.3",
      status: "disetujui",
      startsAt: slots[0].startsAt,
      endsAt: slots[1].endsAt,
      slots,
    });
    const state = { created: [multi], decisions: {} };

    expect(mergeAdminRequests([], state, "ruangan", ["H.5.3"]).map((item) => item.id)).toEqual(["mock-multi"]);
    expect(heldBookings(state, "ruangan", roomIds)).toEqual([
      { unitId: "room-h52", startsAt: slots[0].startsAt, endsAt: slots[0].endsAt },
      { unitId: "room-h53", startsAt: slots[1].startsAt, endsAt: slots[1].endsAt },
    ]);
    expect(approvedRoomBookings(state, ["H.5.2", "H.5.3"], "2026-11-20")).toMatchObject([
      { id: "mock-multi-0", unitName: "H.5.2", startsAt: slots[0].startsAt, endsAt: slots[0].endsAt },
      { id: "mock-multi-1", unitName: "H.5.3", startsAt: slots[1].startsAt, endsAt: slots[1].endsAt },
    ]);
    expect(mergeOwnHistory([], state, "ruangan", "usr-ormawa")[0].slots).toEqual(slots);
  });
});
