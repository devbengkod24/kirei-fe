import { toWibDateKey } from "@/lib/date";
import type { ReservationRecord, ReservationRequest, ReservationStatus, ReservationType, VehicleTrip } from "@/types/reservation";
import { wibDateTime } from "./time";

/* ---------- Borrower: own reservations and history ---------- */

/** One sample PDF stands in for every uploaded letter. */
const SAMPLE_LETTER_URL = "/samples/surat-peminjaman.pdf";

const BOOKER ={ bookerName: "Dian Nuswantoro Computer Club", bookerEmail: "nurudin911@gmail.com" };

const UNITS: Record<ReservationType, string[]> = {
  ruangan: ["H.5.2", "H.4.6", "H.2.12", "H.6.7", "H.3.7"],
  kendaraan: ["Toyota Hiace, 1 unit", "Bus Udinus, 1 unit", "Toyota Innova, 2 unit"],
  gor: ["GOR Udinus"],
};

const PURPOSES = ["Rapat Pengurus", "Seminar", "Latihan Rutin", "Workshop", "Kunjungan Industri"];
const PAST_STATUSES: ReservationStatus[] = ["selesai", "selesai", "ditolak", "selesai", "ditolak"];

// TODO: kirei-api stores the reason the admin types when rejecting; these stand in for it.
const REJECTION_REASONS = [
  "Surat peminjaman belum ditandatangani pembina.",
  "Jadwal bentrok dengan kegiatan fakultas yang sudah terjadwal.",
  "Keperluan kurang jelas. Lengkapi rincian kegiatan lalu ajukan ulang.",
];
const rejectionReason = (status: ReservationStatus, index: number) =>
  status === "ditolak" ? REJECTION_REASONS[index % REJECTION_REASONS.length] : null;

let sequence = 0;

function record(
  type: ReservationType,
  todayKey: string,
  days: number,
  [start, end]: [string, string],
  status: ReservationStatus,
  extra: Partial<ReservationRecord> = {},
): ReservationRecord {
  sequence += 1;
  return {
    id: `res-${type}-${sequence}`,
    type,
    status,
    startsAt: wibDateTime(todayKey, days, start),
    endsAt: wibDateTime(todayKey, days, end),
    ...BOOKER,
    unitName: UNITS[type][sequence % UNITS[type].length],
    purpose: PURPOSES[sequence % PURPOSES.length],
    cancellationReason: null,
    rejectionReason: rejectionReason(status, sequence),
    ...extra,
  };
}

// Past trips in the borrower's history; unitName matches the vehicle and units, as the demo store writes it.
const PAST_TRIPS: { unitName: string; trip: VehicleTrip }[] = [
  { unitName: "Bus Udinus, 1 unit", trip: { destination: "Kudus, Pati", participants: 35, destinations: ["Kudus", "Pati"], vehicle: { id: "vehicle-bus", name: "Bus Udinus", units: 1 }, kind: "antar_jemput" } },
  { unitName: "Toyota Hiace, 2 unit", trip: { destination: "Yogyakarta", participants: 25, destinations: ["Yogyakarta"], vehicle: { id: "vehicle-hiace", name: "Toyota Hiace", units: 2 }, kind: "menginap" } },
  { unitName: "Toyota Innova, 1 unit", trip: { destination: "Salatiga", participants: 5, destinations: ["Salatiga"], vehicle: { id: "vehicle-innova", name: "Toyota Innova", units: 1 }, kind: "antar_jemput" } },
  { unitName: "Bus Udinus, 2 unit", trip: { destination: "Bandungan, Ambarawa, Semarang", participants: 70, destinations: ["Bandungan", "Ambarawa", "Semarang"], vehicle: { id: "vehicle-bus", name: "Bus Udinus", units: 2 }, kind: "menginap" } },
];

function pastRecords(type: ReservationType, todayKey: string, count: number) {
  return Array.from({ length: count }, (_, index) =>
    record(
      type,
      todayKey,
      -(index * 3 + 2),
      ["08:00", "10:00"],
      PAST_STATUSES[index % PAST_STATUSES.length],
      type === "kendaraan" ? PAST_TRIPS[index % PAST_TRIPS.length] : {},
    ),
  );
}

// Sample data shaped after the Figma V3 mockup. Dates are relative to `now` so the
// "Hari ini" group is never empty. Kendaraan has no active reservation on purpose,
// to show the empty state.
export function buildReservationHistoryMock(now: Date): ReservationRecord[] {
  sequence = 0;
  const todayKey = toWibDateKey(now);

  return [
    record("ruangan", todayKey, 0, ["08:00", "10:00"], "disetujui"),
    record("ruangan", todayKey, 1, ["13:00", "15:00"], "disetujui"),
    record("ruangan", todayKey, 2, ["09:00", "11:00"], "menunggu_persetujuan"),
    record("ruangan", todayKey, 5, ["10:30", "12:30"], "disetujui"),
    record("gor", todayKey, 3, ["15:00", "17:00"], "menunggu_persetujuan"),
    ...pastRecords("ruangan", todayKey, 23),
    ...pastRecords("kendaraan", todayKey, 4),
    ...pastRecords("gor", todayKey, 6),
  ];
}

/* ---------- Admin: incoming reservation requests ---------- */

/** Made-up mobile numbers in the 08xx format the form accepts. */
const samplePhone = (index: number) => `0812${String(3400000 + index * 7919).padStart(8, "0")}`;

interface Row {
  days: number;
  start: string;
  end: string;
  borrowerName: string;
  borrowerDetail: string;
  buildingName?: string;
  roomName: string;
  purpose: string;
  status: ReservationStatus;
  borrowerFakultasId?: string | null;
  borrowerFakultasName?: string | null;
  isCrossFaculty?: boolean;
}

// Names and purposes are the sample rows from the Figma V3 mockup, plus cross-faculty and multi-building cases.
const ROWS: Row[] = [
  { days: 1, start: "08:00", end: "10:00", borrowerName: "Prof. Dr. Aris Marjuni, S.Si., M.Kom.", borrowerDetail: "Dosen • NPP: 19750312", roomName: "H.5.1", purpose: "Belajar mandiri", status: "menunggu_persetujuan", borrowerFakultasId: "fik", borrowerFakultasName: "Fakultas Ilmu Komputer", isCrossFaculty: false },
  { days: 1, start: "10:30", end: "12:30", borrowerName: "Dr. Maria Lestari, M.Pd.", borrowerDetail: "Dosen • NPP: 19800521", roomName: "H.5.2", purpose: "Diskusi kelompok", status: "menunggu_persetujuan", borrowerFakultasId: "fik", borrowerFakultasName: "Fakultas Ilmu Komputer", isCrossFaculty: false },
  { days: 2, start: "13:00", end: "15:00", borrowerName: "Ir. Budi Santoso, M.T.", borrowerDetail: "Dosen FT • NPP: 19781109", roomName: "H.5.3", purpose: "Praktikum lintas fakultas", status: "menunggu_persetujuan", borrowerFakultasId: "ft", borrowerFakultasName: "Fakultas Teknik", isCrossFaculty: true },
  { days: 3, start: "15:30", end: "17:30", borrowerName: "Dr. Siti Nurhaliza, M.A.", borrowerDetail: "Dosen FIB • NPP: 19850217", roomName: "H.5.4", purpose: "Presentasi proyek kolaborasi", status: "menunggu_persetujuan", borrowerFakultasId: "fib", borrowerFakultasName: "Fakultas Ilmu Budaya", isCrossFaculty: true },
  { days: 3, start: "10:20", end: "12:00", borrowerName: "Dian Nuswantoro Computer Club", borrowerDetail: "Ormawa", roomName: "H.7", purpose: "Rapat kerja", status: "menunggu_persetujuan", borrowerFakultasId: null, isCrossFaculty: false },
  { days: 4, start: "09:00", end: "11:00", borrowerName: "Dr. Hendra Gunawan, S.Kom", borrowerDetail: "Dosen Pembimbing BEM • NPP: 19820411", roomName: "H.6.1", purpose: "Rapat kerja", status: "menunggu_persetujuan", borrowerFakultasId: "fik", borrowerFakultasName: "Fakultas Ilmu Komputer", isCrossFaculty: false },
  // Ormawa book as the organisation, so the borrower is the ormawa name, never a member's.
  { days: 0, start: "07:00", end: "09:00", borrowerName: "HMTI", borrowerDetail: "Ormawa", roomName: "H.5.3", purpose: "Belajar kelompok", status: "selesai" },
  { days: 0, start: "09:30", end: "11:30", borrowerName: "HMTI", borrowerDetail: "Ormawa", roomName: "H.5.3", purpose: "Kegiatan organisasi", status: "disetujui" },
  { days: 0, start: "13:00", end: "15:00", borrowerName: "BEM Universitas", borrowerDetail: "Ormawa", roomName: "H.5.6", purpose: "Belajar mandiri", status: "disetujui", borrowerFakultasName: "Ormawa Universitas", isCrossFaculty: true },
  { days: 0, start: "15:00", end: "17:00", borrowerName: "Himpunan Mahasiswa Sistem Informasi", borrowerDetail: "Ormawa", roomName: "H.7.2", purpose: "Penelitian", status: "disetujui" },
  { days: -2, start: "08:00", end: "10:00", borrowerName: "Prof. Dr. Aris Marjuni, S.Si., M.Kom.", borrowerDetail: "Dosen • NPP: 19750312", roomName: "H.5.1", purpose: "Belajar mandiri", status: "selesai" },
  { days: -3, start: "10:30", end: "12:30", borrowerName: "Dr. Rina Sari, M.Pd.", borrowerDetail: "Dosen • NPP: 19830704", roomName: "H.5.2", purpose: "Diskusi kelompok", status: "ditolak" },
  { days: -5, start: "13:00", end: "15:00", borrowerName: "Mr. Budi Santoso, S.T.", borrowerDetail: "Dosen • NPP: 19790123", roomName: "H.5.3", purpose: "Praktikum", status: "ditolak" },
  { days: -6, start: "09:00", end: "11:00", borrowerName: "Dr. Lisa Ananda, M.A.", borrowerDetail: "Dosen • NPP: 19870915", roomName: "H.5.4", purpose: "Presentasi proyek", status: "selesai" },
  { days: -8, start: "13:00", end: "14:00", borrowerName: "HMTI", borrowerDetail: "Ormawa", roomName: "H.6.1", purpose: "Rapat pengurus", status: "ditolak" },
  // Gedung D (FT), Gedung I (FIB), and Gedung E (BIUM / Admin Universitas)
  { days: 1, start: "09:00", end: "11:00", borrowerName: "Dr. Maria Lestari, M.Pd.", borrowerDetail: "Dosen FIK • NPP: 19800521", buildingName: "Gedung D", roomName: "D.2.1", purpose: "Ujian proyek lintas fakultas", status: "menunggu_persetujuan", borrowerFakultasId: "fik", borrowerFakultasName: "Fakultas Ilmu Komputer", isCrossFaculty: true },
  { days: 0, start: "10:00", end: "12:00", borrowerName: "Engineering Society", borrowerDetail: "Ormawa", buildingName: "Gedung D", roomName: "D.2.2", purpose: "Workshop robotik", status: "disetujui" },
  { days: 2, start: "13:00", end: "15:00", borrowerName: "Ir. Budi Santoso, M.T.", borrowerDetail: "Dosen FT • NPP: 19781109", buildingName: "Gedung I", roomName: "I.2.1", purpose: "Kuliah tamu gabungan", status: "menunggu_persetujuan", borrowerFakultasId: "ft", borrowerFakultasName: "Fakultas Teknik", isCrossFaculty: true },
  { days: 1, start: "10:00", end: "12:00", borrowerName: "Dr. Bambang Wijaya, S.E., M.M.", borrowerDetail: "Dosen FEB • NPP: 19790602", buildingName: "Gedung E", roomName: "E.2.1", purpose: "Seminar kewirausahaan", status: "menunggu_persetujuan", borrowerFakultasId: "feb", borrowerFakultasName: "Fakultas Ekonomi dan Bisnis", isCrossFaculty: false },
];

export function buildReservationsMock(now: Date): ReservationRequest[] {
  const todayKey = toWibDateKey(now);
  return ROWS.map((row, index) => ({
    id: `res-${String(index + 1).padStart(3, "0")}`,
    type: "ruangan",
    startsAt: wibDateTime(todayKey, row.days, row.start),
    endsAt: wibDateTime(todayKey, row.days, row.end),
    buildingName: row.buildingName ?? "Gedung H",
    roomName: row.roomName,
    status: row.status,
    borrowerName: row.borrowerName,
    borrowerDetail: row.borrowerDetail,
    phone: samplePhone(index),
    purpose: row.purpose,
    letterFileName: index % 4 === 3 ? null : `Surat Peminjaman Ruang ${row.roomName}.pdf`,
    letterUrl: index % 4 === 3 ? null : SAMPLE_LETTER_URL,
    rejectionReason: rejectionReason(row.status, index),
    hardCopySubmitted: index % 2 === 0,
    ...(row.borrowerFakultasId !== undefined ? { borrowerFakultasId: row.borrowerFakultasId } : {}),
    ...(row.borrowerFakultasName ? { borrowerFakultasName: row.borrowerFakultasName } : {}),
    ...(row.isCrossFaculty !== undefined ? { isCrossFaculty: row.isCrossFaculty } : {}),
  }));
}

// GOR and vehicle requests, for the admin universitas and admin gedung khusus GOR pages.
type FacilityRow = Row & {
  type: "gor" | "kendaraan";
  buildingName: string;
  activity?: string;
  trip?: VehicleTrip;
};

// A vehicle request names the type and units asked for (trip.vehicle); the approving admin assigns
// the actual units, so a pending one has no roomName yet.
const FACILITY_ROWS: FacilityRow[] = [
  { type: "gor", buildingName: "GOR Udinus", roomName: "GOR Udinus", days: 0, start: "16:00", end: "18:00", borrowerName: "UKM Bulu Tangkis", borrowerDetail: "Ormawa", purpose: "Latihan rutin badminton", activity: "Badminton", status: "disetujui" },
  { type: "gor", buildingName: "GOR Udinus", roomName: "GOR Udinus", days: 0, start: "08:00", end: "09:00", borrowerName: "UKM Futsal", borrowerDetail: "Ormawa", purpose: "Latihan futsal", activity: "Futsal", status: "selesai" },
  { type: "gor", buildingName: "GOR Udinus", roomName: "GOR Udinus", days: 2, start: "15:00", end: "17:00", borrowerName: "HMTI", borrowerDetail: "Ormawa", purpose: "Turnamen voli antar angkatan", activity: "Voli", status: "menunggu_persetujuan", borrowerFakultasId: "fik", borrowerFakultasName: "Fakultas Ilmu Komputer", isCrossFaculty: true },
  { type: "gor", buildingName: "GOR Udinus", roomName: "GOR Udinus", days: 3, start: "10:00", end: "12:00", borrowerName: "Dr. Bambang Wijaya, S.E., M.M.", borrowerDetail: "Dosen FEB • NPP: 19790602", purpose: "Pertandingan persahabatan antar fakultas", activity: "Badminton", status: "menunggu_persetujuan", borrowerFakultasId: "feb", borrowerFakultasName: "Fakultas Ekonomi dan Bisnis", isCrossFaculty: true },
  { type: "gor", buildingName: "GOR Udinus", roomName: "GOR Udinus", days: 4, start: "18:00", end: "20:00", borrowerName: "UKM Basket", borrowerDetail: "Ormawa", purpose: "Persiapan liga mahasiswa", activity: "Basket", status: "menunggu_persetujuan" },
  { type: "gor", buildingName: "GOR Udinus", roomName: "GOR Udinus", days: -3, start: "16:00", end: "18:00", borrowerName: "UKM Bulu Tangkis", borrowerDetail: "Ormawa", purpose: "Latihan rutin badminton", activity: "Badminton", status: "selesai" },
  { type: "kendaraan", buildingName: "Kendaraan", roomName: "Toyota Hiace", days: 0, start: "06:00", end: "18:00", borrowerName: "BEM Universitas", borrowerDetail: "Ormawa", purpose: "Kunjungan industri ke Kudus", trip: { destination: "Kudus", participants: 14, destinations: ["Kudus"], vehicle: { id: "vehicle-hiace", name: "Toyota Hiace", units: 1 }, kind: "antar_jemput" }, status: "disetujui" },
  { type: "kendaraan", buildingName: "Kendaraan", roomName: "", days: 3, start: "05:00", end: "20:00", borrowerName: "Dr. Hendra Gunawan, S.Kom", borrowerDetail: "Dosen Pembimbing BEM • NPP: 19820411", purpose: "Studi banding ke Yogyakarta", trip: { destination: "Yogyakarta, Magelang", participants: 35, destinations: ["Yogyakarta", "Magelang"], vehicle: { id: "vehicle-bus", name: "Bus Udinus", units: 1 }, kind: "antar_jemput" }, status: "menunggu_persetujuan" },
  { type: "kendaraan", buildingName: "Kendaraan", roomName: "", days: 1, start: "08:00", end: "15:00", borrowerName: "Dr. Maria Lestari, M.Pd.", borrowerDetail: "Dosen • NPP: 19800521", purpose: "Pendampingan lomba", trip: { destination: "Salatiga", participants: 6, destinations: ["Salatiga"], vehicle: { id: "vehicle-innova", name: "Toyota Innova", units: 1 }, kind: "antar_jemput" }, status: "menunggu_persetujuan" },
  { type: "kendaraan", buildingName: "Kendaraan", roomName: "Toyota Hiace", days: -6, start: "07:00", end: "17:00", borrowerName: "HMTI", borrowerDetail: "Ormawa", purpose: "Bakti sosial", trip: { destination: "Demak", participants: 12 }, status: "selesai" },
  { type: "gor", buildingName: "GOR Udinus", roomName: "GOR Udinus", days: -7, start: "18:00", end: "20:00", borrowerName: "HMTI", borrowerDetail: "Ormawa", purpose: "Futsal antar angkatan", activity: "Futsal", status: "ditolak" },
  { type: "kendaraan", buildingName: "Kendaraan", roomName: "", days: -10, start: "06:00", end: "19:00", borrowerName: "HMTI", borrowerDetail: "Ormawa", purpose: "Rekreasi pengurus", trip: { destination: "Bandungan", participants: 20 }, status: "ditolak" },
];

export function buildFacilityRequestsMock(now: Date): ReservationRequest[] {
  const todayKey = toWibDateKey(now);
  return FACILITY_ROWS.map((row, index) => ({
    id: `res-${row.type}-${String(index + 1).padStart(3, "0")}`,
    type: row.type,
    startsAt: wibDateTime(todayKey, row.days, row.start),
    endsAt: wibDateTime(todayKey, row.days, row.end),
    buildingName: row.buildingName,
    roomName: row.roomName,
    status: row.status,
    borrowerName: row.borrowerName,
    borrowerDetail: row.borrowerDetail,
    phone: samplePhone(index + 40),
    purpose: row.purpose,
    letterFileName: `Surat Peminjaman ${row.type === "gor" ? row.roomName : "Kendaraan"}.pdf`,
    letterUrl: SAMPLE_LETTER_URL,
    activity: row.activity,
    rejectionReason: rejectionReason(row.status, index),
    hardCopySubmitted: index % 2 === 0,
    trip: row.trip,
    ...(row.borrowerFakultasId !== undefined ? { borrowerFakultasId: row.borrowerFakultasId } : {}),
    ...(row.borrowerFakultasName ? { borrowerFakultasName: row.borrowerFakultasName } : {}),
    ...(row.isCrossFaculty !== undefined ? { isCrossFaculty: row.isCrossFaculty } : {}),
  }));
}
