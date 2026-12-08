import { describe, expect, it } from "vitest";
import type { ReservationRequest } from "@/types/reservation";
import { freeUnitsNow } from "./freeUnits";

const now = new Date("2026-12-08T03:00:00Z");
const reservation = (overrides: Partial<ReservationRequest>): ReservationRequest => ({
  id: "r",
  type: "ruangan",
  startsAt: "2026-12-08T02:00:00Z",
  endsAt: "2026-12-08T04:00:00Z",
  buildingName: "Gedung H",
  roomName: "H.5.1",
  status: "disetujui",
  borrowerName: "HMTI",
  borrowerDetail: "Ormawa",
  purpose: "Rapat",
  phone: null,
  letterFileName: null,
  letterUrl: null,
  rejectionReason: null,
  ...overrides,
});
const rooms = [
  { name: "H.5.1", isActive: true },
  { name: "H.5.2", isActive: true },
  { name: "H.5.3", isActive: true },
  { name: "H.5.4", isActive: false },
];

describe("freeUnitsNow", () => {
  it("leaves out inactive rooms and rooms an approved reservation is using right now", () => {
    expect(freeUnitsNow(rooms, [reservation({})], now)).toBe(2);
  });

  it("ignores reservations that are over, not started, finished or not approved", () => {
    const others = [
      reservation({ id: "a", roomName: "H.5.2", endsAt: "2026-12-08T03:00:00Z" }),
      reservation({ id: "b", roomName: "H.5.2", startsAt: "2026-12-08T05:00:00Z", endsAt: "2026-12-08T06:00:00Z" }),
      reservation({ id: "c", roomName: "H.5.3", status: "selesai" }),
      reservation({ id: "d", roomName: "H.5.3", status: "menunggu_persetujuan" }),
    ];
    expect(freeUnitsNow(rooms, others, now)).toBe(3);
  });

  it("counts every room of a multi-room request that is running now", () => {
    const multi = reservation({
      roomName: "H.5.1",
      slots: [
        { roomName: "H.5.1", startsAt: "2026-12-08T02:00:00Z", endsAt: "2026-12-08T04:00:00Z" },
        { roomName: "H.5.2", startsAt: "2026-12-08T02:30:00Z", endsAt: "2026-12-08T03:30:00Z" },
      ],
    });
    expect(freeUnitsNow(rooms, [multi], now)).toBe(1);
  });

  it("finds a GOR by its building name", () => {
    const gor = reservation({ type: "gor", roomName: "Lapangan 1", buildingName: "GOR Udinus" });
    expect(freeUnitsNow([{ name: "GOR Udinus", isActive: true }], [gor], now)).toBe(0);
  });
});
