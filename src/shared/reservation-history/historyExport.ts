import {
  formatDateShortWIB,
  formatDayRangeShortWIB,
  formatTimeSpanWIB,
  toWibDateKey,
} from "@/lib/date";
import {
  buildDateRangePart,
  exportRowsToExcel,
  exportRowsToPdf,
  type ExportColumn,
  type ExportRow,
} from "@/shared/export/tabularExport";
import { reservationStatusLabel } from "@/shared/reservation/ReservationStatusBadge";
import { isWholeDayType, reservationDateShort } from "@/shared/reservation/reservationTime";
import { RESERVATION_UNIT_LABEL } from "@/shared/reservation/reservationTypes";
import { tripText } from "@/shared/reservation/vehicleTrip";
import type { ReservationRecord, ReservationRequest, ReservationType } from "@/types/reservation";

export { exportRowsToExcel, exportRowsToPdf, type ExportColumn, type ExportRow };

/** Export columns matching the reservation history table for each facility type. */
export function exportColumnsForType(tipe: ReservationType): readonly ExportColumn[] {
  const unitLabel = RESERVATION_UNIT_LABEL[tipe];
  return [
    { key: "date", header: "Tanggal" },
    { key: "bookerName", header: "Nama Pemesan" },
    ...(unitLabel ? [{ key: "unit", header: unitLabel }] : []),
    ...(!isWholeDayType(tipe) ? [{ key: "time", header: "Waktu (WIB)" }] : []),
    { key: "purpose", header: "Keperluan" },
    { key: "rejectionReason", header: "Alasan Ditolak" },
    { key: "status", header: "Status" },
  ];
}

function vehicleSummary(unitName: string, trip?: ReservationRecord["trip"]): string {
  if (!trip) return unitName || "-";
  const details = [trip.destination, tripText(trip)].filter(Boolean).join(" | ");
  return unitName ? `${unitName} (${details})` : details || "-";
}

/** Maps a borrower/shared ReservationRecord into display strings for Excel/PDF export. */
export function mapHistoryRecordToRow(record: ReservationRecord, tipe: ReservationType): ExportRow {
  const wholeDays = isWholeDayType(tipe);
  const date = wholeDays ? formatDayRangeShortWIB(record.startsAt, record.endsAt) : formatDateShortWIB(record.startsAt);
  const purpose = record.cancellationReason
    ? `${record.purpose} (Alasan dibatalkan: ${record.cancellationReason})`
    : record.purpose;
  return {
    date,
    bookerName: record.bookerName,
    ...(RESERVATION_UNIT_LABEL[tipe]
      ? { unit: tipe === "kendaraan" ? vehicleSummary(record.unitName, record.trip) : record.unitName || "-" }
      : {}),
    ...(!wholeDays ? { time: `${formatTimeSpanWIB(record.startsAt, record.endsAt)} WIB` } : {}),
    purpose,
    rejectionReason: record.status === "ditolak" ? (record.rejectionReason ?? "Alasan belum dicatat.") : "-",
    status: reservationStatusLabel(record.status),
  };
}

/** Maps an admin ReservationRequest (Kelola Reservasi -> Riwayat) into export columns. */
export function mapAdminRequestToRow(request: ReservationRequest, tipe: ReservationType): ExportRow {
  const wholeDays = isWholeDayType(tipe);
  const unit =
    tipe === "kendaraan"
      ? vehicleSummary(request.roomName, request.trip)
      : request.roomName || "-";
  return {
    date: reservationDateShort(request),
    bookerName: request.borrowerName,
    ...(RESERVATION_UNIT_LABEL[tipe] ? { unit } : {}),
    ...(!wholeDays ? { time: `${formatTimeSpanWIB(request.startsAt, request.endsAt)} WIB` } : {}),
    purpose: request.purpose,
    rejectionReason: request.status === "ditolak" ? (request.rejectionReason ?? "Alasan belum dicatat.") : "-",
    status: reservationStatusLabel(request.status),
  };
}

/** Builds a descriptive filename containing reservation type and active WIB date range. */
export function buildHistoryExportFilename(
  tipe: ReservationType,
  items: readonly { startsAt: string; endsAt: string }[],
  ext: "xlsx" | "pdf",
  fallbackNow: Date = new Date(),
): string {
  const wholeDays = isWholeDayType(tipe);
  const keys = items.flatMap((item) => {
    const startKey = toWibDateKey(item.startsAt);
    const endKey = toWibDateKey(wholeDays ? Math.max(Date.parse(item.startsAt), Date.parse(item.endsAt) - 1) : item.endsAt);
    return [startKey, endKey];
  });
  return `riwayat-reservasi-${tipe}-${buildDateRangePart(keys, fallbackNow)}.${ext}`;
}
