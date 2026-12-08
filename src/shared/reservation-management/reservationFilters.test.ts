import { describe, expect, it } from "vitest";
import type { ReservationRequest } from "@/types/reservation";
import { DEFAULT_RESERVATION_FILTER, filterReservations, reservationFilterGroups } from "./reservationFilters";

const base: ReservationRequest = {
  id: "r1",
  type: "ruangan",
  startsAt: "2026-12-09T01:00:00Z",
  endsAt: "2026-12-09T03:00:00Z",
  buildingName: "Gedung H",
  roomName: "H.5.1",
  status: "menunggu_persetujuan",
  borrowerName: "Prof. Dr. Aris Marjuni",
  borrowerDetail: "Dosen",
  purpose: "Belajar mandiri",
  phone: null,
  letterFileName: null,
  letterUrl: null,
  rejectionReason: null,
};
const rows: ReservationRequest[] = [
  { ...base, hardCopySubmitted: true },
  { ...base, id: "r2", roomName: "H.5.3", borrowerName: "Ir. Budi Santoso", purpose: "Praktikum", isCrossFaculty: true },
  { ...base, id: "r3", status: "ditolak", borrowerName: "Dian Nuswantoro Computer Club", purpose: "Rapat kerja" },
];
const ids = (list: ReservationRequest[]) => list.map((row) => row.id);

describe("filterReservations", () => {
  it("searches the borrower, room and purpose, ignoring case", () => {
    expect(ids(filterReservations(rows, "budi", DEFAULT_RESERVATION_FILTER))).toEqual(["r2"]);
    expect(ids(filterReservations(rows, "h.5.3", DEFAULT_RESERVATION_FILTER))).toEqual(["r2"]);
    expect(ids(filterReservations(rows, "RAPAT", DEFAULT_RESERVATION_FILTER))).toEqual(["r3"]);
  });

  it("filters by hard copy, cross-faculty borrower and status", () => {
    expect(ids(filterReservations(rows, "", { ...DEFAULT_RESERVATION_FILTER, hardCopy: "sudah" }))).toEqual(["r1"]);
    expect(ids(filterReservations(rows, "", { ...DEFAULT_RESERVATION_FILTER, hardCopy: "belum" }))).toEqual(["r2", "r3"]);
    expect(ids(filterReservations(rows, "", { ...DEFAULT_RESERVATION_FILTER, pemesan: "lintas" }))).toEqual(["r2"]);
    expect(ids(filterReservations(rows, "", { ...DEFAULT_RESERVATION_FILTER, pemesan: "sendiri" }))).toEqual(["r1", "r3"]);
    expect(ids(filterReservations(rows, "", { ...DEFAULT_RESERVATION_FILTER, status: "ditolak" }))).toEqual(["r3"]);
  });
});

describe("reservationFilterGroups", () => {
  it("offers hard copy on Persetujuan, status on Riwayat, and no faculty group for vehicles", () => {
    expect(reservationFilterGroups("ruangan", "persetujuan").map((group) => group.legend)).toEqual(["Hard Copy", "Pemesan"]);
    expect(reservationFilterGroups("gor", "riwayat").map((group) => group.legend)).toEqual(["Status", "Pemesan"]);
    expect(reservationFilterGroups("kendaraan", "riwayat").map((group) => group.legend)).toEqual(["Status"]);
  });
});
