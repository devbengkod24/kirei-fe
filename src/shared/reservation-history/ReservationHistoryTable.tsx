import { Card } from "@/components/ui/Card";
import { LinkPagination } from "@/components/ui/LinkPagination";
import { PerPageSelect } from "@/components/ui/PerPageSelect";
import { TABLE, TABLE_CELL, TABLE_HEAD_CELL, TABLE_ROW } from "@/components/ui/table";
import { formatDateShortWIB, formatDayRangeShortWIB, formatTimeSpanWIB } from "@/lib/date";
import type { ReservationRecord, ReservationType } from "@/types/reservation";
import { ReservationStatusBadge } from "@/shared/reservation/ReservationStatusBadge";
import { RESERVATION_TYPE_LABEL, RESERVATION_UNIT_LABEL } from "@/shared/reservation/reservationTypes";
import { tripText } from "@/shared/reservation/vehicleTrip";
import { hasDriverInfo } from "./ActiveReservationCard";
import { ExportHistoryButtons } from "./ExportHistoryButtons";
import { exportColumnsForType, mapHistoryRecordToRow } from "./historyExport";
import { HISTORY_PARAMS, PER_PAGE_OPTIONS } from "./query";

/** "Slamet Riyadi · 0812…" with a call link, or "Belum ditentukan" before the admin assigns one. */
function DriverText({ reservation }: { reservation: ReservationRecord }) {
  if (!reservation.driver) return <span>Sopir: Belum ditentukan</span>;
  return (
    <span>
      Sopir: {reservation.driver.name} ·{" "}
      <a href={`tel:${reservation.driver.phone}`} className="text-primary underline-offset-2 hover:underline">
        {reservation.driver.phone}
      </a>
    </span>
  );
}

export interface ReservationHistoryTableProps {
  tipe: ReservationType;
  items: ReservationRecord[];
  /** Full filtered list for Excel/PDF export (all pages, not just the active slice). Defaults to `items`. */
  exportItems?: ReservationRecord[];
  page: number;
  perPage: number;
  totalPages: number;
  prevHref: string | null;
  nextHref: string | null;
  /** Search params to keep when the page size changes (without page and page size). */
  baseParams: Record<string, string>;
  /** The Nama Pemesan column. Off on a borrower's own history, where every row is theirs. */
  showBooker?: boolean;
}

const TH = `${TABLE_HEAD_CELL} text-left`;
const TD = TABLE_CELL;

/** Only a rejected reservation has a reason; other rows show "-" so the column stays aligned. */
const rejectionText = (reservation: ReservationRecord) =>
  reservation.status === "ditolak" ? (reservation.rejectionReason ?? "Alasan belum dicatat.") : "-";

/** The rejection reason has its own column, so only a cancellation reason sits under the purpose. */
function Purpose({ reservation }: { reservation: ReservationRecord }) {
  return (
    <>
      {reservation.purpose}
      {reservation.cancellationReason && (
        <span className="mt-1 block rounded-inner bg-danger-soft px-2 py-1 text-[11px] text-danger">
          <span className="font-semibold">Alasan dibatalkan:</span> {reservation.cancellationReason}
        </span>
      )}
    </>
  );
}

export function ReservationHistoryTable({
  tipe,
  items,
  exportItems = items,
  page,
  perPage,
  totalPages,
  prevHref,
  nextHref,
  baseParams,
  showBooker = true,
}: ReservationHistoryTableProps) {
  const unitLabel = RESERVATION_UNIT_LABEL[tipe];
  // Vehicles are booked by whole days: the date column shows the range and there is no time.
  const wholeDays = tipe === "kendaraan";
  const dateText = (reservation: ReservationRecord) =>
    wholeDays ? formatDayRangeShortWIB(reservation.startsAt, reservation.endsAt) : formatDateShortWIB(reservation.startsAt);
  const title = `Riwayat Reservasi ${RESERVATION_TYPE_LABEL[tipe]}`;
  const exportColumns = exportColumnsForType(tipe);
  const exportRows = exportItems.map((record) => mapHistoryRecordToRow(record, tipe));

  return (
    <Card as="section" aria-labelledby="history-title" className="flex flex-1 flex-col gap-6 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="history-title" className="text-base font-semibold tracking-wide">
          {title}
        </h2>
        {exportRows.length > 0 && (
          <ExportHistoryButtons
            tipe={tipe}
            title={title}
            columns={exportColumns}
            rows={exportRows}
            dateItems={exportItems}
          />
        )}
      </div>

      {items.length === 0 ? (
        <p className="flex flex-1 items-center justify-center py-8 text-center text-sm text-muted">Belum ada riwayat reservasi {RESERVATION_TYPE_LABEL[tipe]}.</p>
      ) : (
        <>
          <table className={`hidden ${TABLE} lg:table`}>
            <caption className="sr-only">{title}, halaman {page} dari {totalPages}</caption>
            <thead>
              <tr className={TABLE_ROW}>
                <th scope="col" className={TH}>Tanggal</th>
                {showBooker && <th scope="col" className={TH}>Nama Pemesan</th>}
                {unitLabel && <th scope="col" className={TH}>{unitLabel}</th>}
                {!wholeDays && <th scope="col" className={TH}>Waktu (WIB)</th>}
                <th scope="col" className={TH}>Keperluan</th>
                <th scope="col" className={TH}>Alasan Ditolak</th>
                <th scope="col" className={`${TABLE_HEAD_CELL} text-center`}>Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((reservation) => (
                <tr key={reservation.id} className={TABLE_ROW}>
                  <td className={`${TD} whitespace-nowrap`}>{dateText(reservation)}</td>
                  {showBooker && <td className={TD}>{reservation.bookerName}</td>}
                  {unitLabel && (
                    <td className={TD}>
                      {reservation.unitName}
                      {/* a trip also lists where it goes and how the group travels */}
                      {reservation.trip && (
                        <span className="mt-0.5 flex flex-col text-[11px] text-muted">
                          <span>{reservation.trip.destination}</span>
                          <span>{tripText(reservation.trip)}</span>
                          {hasDriverInfo(reservation) && <DriverText reservation={reservation} />}
                        </span>
                      )}
                    </td>
                  )}
                  {!wholeDays && (
                    <td className={`${TD} whitespace-nowrap`}>{formatTimeSpanWIB(reservation.startsAt, reservation.endsAt)}</td>
                  )}
                  <td className={TD}>
                    <Purpose reservation={reservation} />
                  </td>
                  <td className={`${TD} max-w-56 ${reservation.status === "ditolak" ? "text-danger" : "text-muted"}`}>
                    {rejectionText(reservation)}
                  </td>
                  <td className={`${TD} text-center`}>
                    <ReservationStatusBadge status={reservation.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="flex flex-col lg:hidden">
            {items.map((reservation) => (
              <li key={reservation.id} className="border-b border-border py-3 first:pt-0">
                <div className="mb-2 flex items-start justify-between gap-3">
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{dateText(reservation)}</span>
                    {!wholeDays && (
                      <span className="text-xs text-muted">{formatTimeSpanWIB(reservation.startsAt, reservation.endsAt)} WIB</span>
                    )}
                  </div>
                  <ReservationStatusBadge status={reservation.status} size="sm" />
                </div>
                {reservation.status === "ditolak" && (
                  <p className="mb-2 rounded-xl bg-danger-soft px-2 py-1 text-xs text-danger">
                    <span className="font-semibold">Alasan ditolak:</span> {rejectionText(reservation)}
                  </p>
                )}
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                  {showBooker && (
                    <>
                      <dt className="text-primary">Pemesan</dt>
                      <dd className="break-words">{reservation.bookerName}</dd>
                    </>
                  )}
                  {unitLabel && (
                    <>
                      <dt className="text-primary">{unitLabel}</dt>
                      <dd>{reservation.unitName}</dd>
                    </>
                  )}
                  {reservation.trip && (
                    <>
                      <dt className="text-primary">Tujuan</dt>
                      <dd className="break-words">{reservation.trip.destination}</dd>
                      <dt className="text-primary">Perjalanan</dt>
                      <dd>{tripText(reservation.trip)}</dd>
                    </>
                  )}
                  {hasDriverInfo(reservation) && (
                    <>
                      <dt className="text-primary">Sopir</dt>
                      <dd>
                        <DriverText reservation={reservation} />
                      </dd>
                    </>
                  )}
                  <dt className="text-primary">Keperluan</dt>
                  <dd className="break-words">
                    <Purpose reservation={reservation} />
                  </dd>
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}

      {items.length > 0 && (
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
          <PerPageSelect value={perPage} options={PER_PAGE_OPTIONS} baseParams={baseParams} paramName={HISTORY_PARAMS.perPage} />
          <LinkPagination page={page} totalPages={totalPages} prevHref={prevHref} nextHref={nextHref} />
        </div>
      )}
    </Card>
  );
}
