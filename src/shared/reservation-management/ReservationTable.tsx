"use client";

import Image from "next/image";
import { useId, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ChoiceFilterForm, countChoiceFilterChanges, isDefaultChoiceFilter } from "@/components/form/ChoiceFilterForm";
import { FilterPopoverButton } from "@/components/ui/FilterPopoverButton";
import { ListToolbar } from "@/components/ui/ListToolbar";
import { Pagination } from "@/components/ui/Pagination";
import { TABLE, TABLE_CELL, TABLE_HEAD_CELL, TABLE_ROW } from "@/components/ui/table";
import { Toast } from "@/components/ui/Toast";
import { usePagination } from "@/hooks/usePagination";
import { formatTimeWIB, toWibDateKey } from "@/lib/date";
import { HardCopyBadge } from "@/shared/reservation/HardCopyBadge";
import { hardCopyLabel, isHardCopySubmitted } from "@/shared/reservation/hardCopy";
import { ReservationDetailDialog } from "@/shared/reservation/ReservationDetailDialog";
import { ReservationStatusBadge } from "@/shared/reservation/ReservationStatusBadge";
import { isWholeDayType, reservationDateShort } from "@/shared/reservation/reservationTime";
import { RESERVATION_TYPE_LABEL } from "@/shared/reservation/reservationTypes";
import { ExportHistoryButtons } from "@/shared/reservation-history/ExportHistoryButtons";
import { exportColumnsForType, mapAdminRequestToRow } from "@/shared/reservation-history/historyExport";
import {
  decideMockReservation,
  mergeAdminRequests,
  setMockHardCopySubmitted,
  type MockDecision,
} from "@/shared/reservation-store/reservationStore";
import { useMockReservations } from "@/shared/reservation-store/useMockReservations";
import { useStaff } from "@/shared/staff/useStaff";
import type { ReservationRequest, ReservationType } from "@/types/reservation";
import type { Staff } from "@/types/staff";
import { requestsForTab, type ReservationTab } from "./requestTabs";
import {
  DEFAULT_RESERVATION_FILTER,
  filterReservations,
  reservationFilterGroups,
  type ReservationFilterValue,
} from "./reservationFilters";
import { ApproveReservationDialog } from "./ApproveReservationDialog";
import { RejectReservationDialog } from "./RejectReservationDialog";
import { TYPE_COLUMNS } from "./typeColumns";
import { VehicleCrewPanel } from "./VehicleCrewPanel";
import { facilityHistoryCsv, vehicleHistoryCsv } from "./vehicleReport";

export interface ReservationTableProps {
  tipe: ReservationType;
  tab: ReservationTab;
  /** Every request in the admin's scope for this type, whatever its status; the table picks the tab's rows. */
  reservations: ReservationRequest[];
  /** Room codes in the admin's scope, for requests created in this browser; null for GOR and vehicles. */
  roomCodes: string[] | null;
  /** Buildings in the admin's scope, so a room added later in Kelola Denah still counts. */
  buildingNames?: string[];
  /**
   * Drivers for vehicle requests. When set, the approve and detail dialogs of a vehicle request show
   * the Sopir and Uang cards, and the vehicle report lists the drivers.
   */
  staff?: Staff[];
  /** Controls placed on the left of the header row above the card, e.g. Ruangan / Kendaraan / GOR tabs. */
  headerLeading?: React.ReactNode;
  /** Additional controls placed on the right of the header row above the card, e.g. a faculty filter. */
  headerToolbar?: React.ReactNode;
}

const TH = `${TABLE_HEAD_CELL} text-left`;
const TD = TABLE_CELL;
const ICON_BUTTON = "flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border transition-colors";

const DEFAULT_LAYOUT = { table: "hidden lg:block", list: "flex flex-col lg:hidden" };
const WIDE_LAYOUT = { table: "hidden overflow-x-auto xl:block", list: "flex flex-col xl:hidden" };

/** Only a rejected reservation has a reason; other rows show "-" so the column stays aligned. */
const rejectionText = (reservation: ReservationRequest) =>
  reservation.status === "ditolak" ? (reservation.rejectionReason ?? "Alasan belum dicatat.") : "-";

const EMPTY_TEXT: Record<ReservationTab, string> = {
  persetujuan: "Tidak ada reservasi yang menunggu persetujuan.",
  riwayat: "Belum ada reservasi yang disetujui, selesai, atau ditolak.",
};

const NO_MATCH_TEXT = "Tidak ada reservasi yang cocok dengan pencarian atau filter.";

/** Reservations table for both tabs: approval actions on "persetujuan", status on "riwayat". */
export function ReservationTable({
  tipe,
  tab,
  reservations: seeded,
  roomCodes,
  buildingNames,
  staff,
  headerLeading,
  headerToolbar,
}: ReservationTableProps) {
  const store = useMockReservations();
  // Decisions and hard copy flags this browser could not store still apply until the page reloads.
  const [unsaved, setUnsaved] = useState<Record<string, MockDecision>>({});
  const [unsavedHardCopy, setUnsavedHardCopy] = useState<Record<string, boolean>>({});
  const reservations = useMemo(
    () =>
      requestsForTab(
        mergeAdminRequests(
          seeded,
          {
            ...store,
            decisions: { ...store.decisions, ...unsaved },
            hardCopy: { ...store.hardCopy, ...unsavedHardCopy },
          },
          tipe,
          roomCodes,
          buildingNames,
        ),
        tab,
      ),
    [seeded, store, unsaved, unsavedHardCopy, tipe, roomCodes, buildingNames, tab],
  );
  const [viewing, setViewing] = useState<ReservationRequest | null>(null);
  const [approving, setApproving] = useState<ReservationRequest | null>(null);
  const [rejecting, setRejecting] = useState<ReservationRequest | null>(null);
  const [notice, setNotice] = useState("");
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ReservationFilterValue>(DEFAULT_RESERVATION_FILTER);
  const [filterOpen, setFilterOpen] = useState(false);
  // What the table, the pages and the exports show: the tab's rows narrowed by the search and the filter.
  const shown = useMemo(() => filterReservations(reservations, query, filter), [reservations, query, filter]);
  const paging = usePagination(shown, 10);
  const isApproval = tab === "persetujuan";
  // Vehicles are booked by whole days: the date column shows the range and there is no time column.
  const wholeDays = isWholeDayType(tipe);
  const columns = TYPE_COLUMNS[tipe];
  // Extra type columns need more room, so the card list stays on until xl.
  const layout = columns.length > 1 ? WIDE_LAYOUT : DEFAULT_LAYOUT;

  // Drivers as this browser has them, so ones added in Kelola Staf show up in the Sopir card and the report.
  const [browserStaff] = useStaff(staff ?? []);
  const vehicleCrew = tipe === "kendaraan" && staff ? browserStaff : null;

  // Sopir and Uang beside every vehicle request: read-only in Riwayat, editable in Persetujuan.
  const crewPanel = (reservation: ReservationRequest, readOnly = false) =>
    vehicleCrew && reservation.status !== "ditolak" ? (
      <VehicleCrewPanel reservation={reservation} staff={vehicleCrew} readOnly={readOnly} />
    ) : undefined;

  const exportReport = () => {
    const csv =
      tipe === "kendaraan"
        ? vehicleHistoryCsv(shown, store.assignments ?? {}, vehicleCrew ?? [])
        : facilityHistoryCsv(tipe, shown);
    const label = RESERVATION_TYPE_LABEL[tipe].toLowerCase();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `riwayat-${label}-${toWibDateKey(new Date())}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    setNotice(`Laporan ${shown.length} reservasi ${label} diunduh.`);
  };

  // Vehicle history shows who drives instead of the rejection reason; the reason stays in the detail.
  const driverName = (reservation: ReservationRequest) => {
    if (reservation.status === "ditolak") return "-";
    const driverId = store.assignments?.[reservation.id]?.driverId;
    return browserStaff.find((member) => member.id === driverId)?.name ?? "-";
  };

  const resolve = (reservation: ReservationRequest, decision: Omit<MockDecision, "decidedAt">, message: string) => {
    // TODO: POST approve/reject through the orval client, then refetch. Until then the demo store keeps it.
    if (!decideMockReservation(reservation.id, decision)) {
      setUnsaved((current) => ({ ...current, [reservation.id]: { ...decision, decidedAt: new Date().toISOString() } }));
    }
    setNotice(message);
  };

  const updateHardCopy = (reservation: ReservationRequest, submitted: boolean) => {
    // TODO: PATCH /reservations/{id}/hard-copy through the orval client, then refetch. Until then the demo store keeps it.
    if (!setMockHardCopySubmitted(reservation.id, submitted)) {
      setUnsavedHardCopy((current) => ({ ...current, [reservation.id]: submitted }));
    }
    const sync = (current: ReservationRequest | null) =>
      current && current.id === reservation.id ? { ...current, hardCopySubmitted: submitted } : current;
    setViewing(sync);
    setApproving(sync);
    setRejecting(sync);
    setNotice(`Status hard copy ${reservation.borrowerName} diubah menjadi ${hardCopyLabel(submitted)}.`);
  };

  // History rows have one action, an eye that opens the details (with the reason when rejected).
  const renderHistoryAction = (reservation: ReservationRequest) => (
    <button
      type="button"
      onClick={() => setViewing(reservation)}
      aria-label={`${reservation.status === "ditolak" ? "Lihat alasan penolakan" : "Lihat detail"} reservasi ${reservation.borrowerName}`}
      className={`${ICON_BUTTON} border-border hover:bg-page`}
    >
      <Image src="/icons/admin/view.svg" alt="" width={14} height={11} />
    </button>
  );

  const renderApprovalActions = (reservation: ReservationRequest) => (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setApproving(reservation)}
        aria-label={`Setujui reservasi ${reservation.borrowerName}`}
        className={`${ICON_BUTTON} border-transparent bg-success-soft hover:border-success`}
      >
        <Image src="/icons/admin/approve.svg" alt="" width={10} height={7} />
      </button>
      <button
        type="button"
        onClick={() => setRejecting(reservation)}
        aria-label={`Tolak reservasi ${reservation.borrowerName}`}
        className={`${ICON_BUTTON} border-danger-soft hover:border-danger-strong hover:bg-danger-soft`}
      >
        <Image src="/icons/admin/reject.svg" alt="" width={7} height={7} />
      </button>
    </div>
  );

  const renderActions = (reservation: ReservationRequest) =>
    isApproval ? renderApprovalActions(reservation) : renderHistoryAction(reservation);

  const exportActions =
    !isApproval && shown.length > 0 ? (
      <>
        <ExportHistoryButtons
          tipe={tipe}
          title={`Riwayat Reservasi ${RESERVATION_TYPE_LABEL[tipe]}`}
          columns={exportColumnsForType(tipe)}
          rows={shown.map((reservation) => mapAdminRequestToRow(reservation, tipe))}
          dateItems={shown}
        />
        {vehicleCrew && (
          <Button variant="primary-outline" onClick={exportReport}>
            Ekspor Laporan
          </Button>
        )}
      </>
    ) : null;

  return (
    <div className="flex flex-col gap-4">
      <Toast message={notice} onDismiss={() => setNotice("")} />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {headerLeading}
        <div className="lg:ml-auto">
          <ListToolbar
            search={{
              id: searchId,
              label: "Cari reservasi",
              value: query,
              placeholder: "Cari pemesan, keperluan",
              onChange: (value) => {
                setQuery(value);
                paging.setPage(1);
              },
            }}
            filter={
              <FilterPopoverButton
                open={filterOpen}
                onOpenChange={setFilterOpen}
                label="Filter reservasi"
                active={!isDefaultChoiceFilter(filter, DEFAULT_RESERVATION_FILTER)}
                activeCount={countChoiceFilterChanges(filter, DEFAULT_RESERVATION_FILTER)}
              >
                <ChoiceFilterForm
                  name="reservation-filter"
                  groups={reservationFilterGroups(tipe, tab)}
                  value={filter}
                  defaults={DEFAULT_RESERVATION_FILTER}
                  onApply={(next) => {
                    setFilter(next);
                    paging.setPage(1);
                    setFilterOpen(false);
                  }}
                />
              </FilterPopoverButton>
            }
            actions={
              headerToolbar || exportActions ? (
                <>
                  {headerToolbar}
                  {exportActions}
                </>
              ) : undefined
            }
          />
        </div>
      </div>
      <Card className="flex flex-col gap-6 p-4">
        {shown.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted">{reservations.length === 0 ? EMPTY_TEXT[tab] : NO_MATCH_TEXT}</p>
      ) : (
        <>
        {/* The wide layout scrolls sideways rather than push the page wider. */}
        <div className={layout.table}>
        <table className={`${TABLE} text-left`}>
          <caption className="sr-only">Tabel reservasi {RESERVATION_TYPE_LABEL[tipe].toLowerCase()}</caption>
            <thead>
              <tr className={TABLE_ROW}>
                <th scope="col" className={TH}>Tanggal</th>
                <th scope="col" className={TH}>Nama Pemesan</th>
                {columns.map((column) => (
                  <th key={column.header} scope="col" className={TH}>{column.header}</th>
                ))}
                {!wholeDays && <th scope="col" className={TH}>Waktu</th>}
                <th scope="col" className={TH}>Keperluan</th>
                {isApproval && <th scope="col" className={TH}>Hard Copy</th>}
                {!isApproval && <th scope="col" className={TH}>Alasan Ditolak</th>}
                {!isApproval && <th scope="col" className={TH}>Status</th>}
                <th scope="col" className={TH}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {paging.items.map((reservation) => (
                <tr key={reservation.id} className={TABLE_ROW}>
                  <td className={`${TD} whitespace-nowrap`}>{reservationDateShort(reservation)}</td>
                  <td className={TD}>
                    <div className="flex flex-col gap-1">
                      <span>{reservation.borrowerName}</span>
                      {reservation.isCrossFaculty && (
                        <div>
                          <Badge tone="warning" size="sm">
                            {reservation.borrowerFakultasName ? `Lintas Fakultas (${reservation.borrowerFakultasName})` : "Lintas Fakultas"}
                          </Badge>
                        </div>
                      )}
                    </div>
                  </td>
                  {columns.map((column) => (
                    <td key={column.header} className={column.nowrap ? `${TD} whitespace-nowrap` : TD}>
                      {column.cell(reservation)}
                    </td>
                  ))}
                  {!wholeDays && (
                    <td className={`${TD} whitespace-nowrap`}>
                      {formatTimeWIB(reservation.startsAt)} - {formatTimeWIB(reservation.endsAt)}
                    </td>
                  )}
                  <td className={TD}>{reservation.purpose}</td>
                  {isApproval && (
                    <td className={TD}>
                      <HardCopyBadge submitted={isHardCopySubmitted(reservation)} />
                    </td>
                  )}
                  {!isApproval && (
                    <td className={`${TD} max-w-56 ${reservation.status === "ditolak" ? "text-danger" : "text-muted"}`}>
                      {rejectionText(reservation)}
                    </td>
                  )}
                  {!isApproval && (
                    <td className={TD}>
                      <ReservationStatusBadge status={reservation.status} />
                    </td>
                  )}
                  <td className={TD}>
                    {renderActions(reservation)}
                  </td>
                </tr>
              ))}
            </tbody>
        </table>
        </div>

        {/* On narrow screens the table becomes a list, like the borrower's history. */}
        <ul className={layout.list}>
          {paging.items.map((reservation) => (
            <li key={reservation.id} className="border-b border-border py-3 first:pt-0">
              <div className="mb-2 flex items-start justify-between gap-3">
                <div className="flex flex-col">
                  <span className="text-sm font-medium">{reservationDateShort(reservation)}</span>
                  {!wholeDays && (
                    <span className="text-xs text-muted">
                      {formatTimeWIB(reservation.startsAt)} - {formatTimeWIB(reservation.endsAt)} WIB
                    </span>
                  )}
                </div>
                {!isApproval && <ReservationStatusBadge status={reservation.status} size="sm" />}
              </div>
              {!isApproval && !wholeDays && reservation.status === "ditolak" && (
                <p className="mb-2 rounded-xl bg-danger-soft px-2 py-1 text-xs text-danger">
                  <span className="font-semibold">Alasan ditolak:</span> {rejectionText(reservation)}
                </p>
              )}
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                <dt className="text-primary">Pemesan</dt>
                <dd className="flex flex-wrap items-center gap-1.5 break-words">
                  <span>{reservation.borrowerName}</span>
                  {reservation.isCrossFaculty && (
                    <Badge tone="warning" size="sm">
                      Lintas Fakultas
                    </Badge>
                  )}
                </dd>
                {columns.map((column) => (
                  <div key={column.header} className="contents">
                    <dt className="text-primary">{column.header}</dt>
                    <dd className="break-words">{column.cell(reservation)}</dd>
                  </div>
                ))}
                <dt className="text-primary">Keperluan</dt>
                <dd className="break-words">{reservation.purpose}</dd>
                {isApproval && (
                  <>
                    <dt className="text-primary">Hard Copy</dt>
                    <dd>
                      <HardCopyBadge submitted={isHardCopySubmitted(reservation)} />
                    </dd>
                  </>
                )}
              </dl>
              <div className="mt-2 flex justify-end">
                {renderActions(reservation)}
              </div>
            </li>
          ))}
        </ul>
        </>
      )}

      <Pagination
        page={paging.page}
        pageCount={paging.pageCount}
        pageSize={paging.pageSize}
        onPageChange={paging.setPage}
        onPageSizeChange={paging.setPageSize}
      />

      {viewing && (
        <ReservationDetailDialog
          reservation={viewing}
          onClose={() => setViewing(null)}
          aside={crewPanel(viewing)}
          onHardCopyChange={(submitted) => updateHardCopy(viewing, submitted)}
        />
      )}
      {approving && (
        <ApproveReservationDialog
          reservation={approving}
          aside={crewPanel(approving)}
          onHardCopyChange={(submitted) => updateHardCopy(approving, submitted)}
          onClose={() => setApproving(null)}
          onApprove={() => {
            resolve(approving, { status: "disetujui", rejectionReason: null }, `Reservasi ${approving.borrowerName} disetujui.`);
            setApproving(null);
          }}
        />
      )}
      {rejecting && (
        <RejectReservationDialog
          reservation={rejecting}
          aside={crewPanel(rejecting)}
          onHardCopyChange={(submitted) => updateHardCopy(rejecting, submitted)}
          onClose={() => setRejecting(null)}
          onReject={(reason) => {
            resolve(
              rejecting,
              { status: "ditolak", rejectionReason: reason },
              `Reservasi ${rejecting.borrowerName} ditolak. Alasan dikirim ke pemesan.`,
            );
            setRejecting(null);
          }}
        />
      )}
      </Card>
    </div>
  );
}
