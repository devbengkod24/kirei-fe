import type { ReservationRequest, ReservationType } from "@/types/reservation";
import type { Staff } from "@/types/staff";
import type { ReservationTab } from "./requestTabs";
import { ReservationTable } from "./ReservationTable";

export interface ReservationManagementProps {
  tipe: ReservationType;
  tab: ReservationTab;
  /** Every request in scope for this type; the table shows the tab's rows. See getReservationCandidates. */
  reservations: ReservationRequest[];
  roomCodes: string[] | null;
  /** Buildings in scope; see getReservationCandidates. */
  buildingNames?: string[];
  /** Controls on the left of the header row, e.g. the Ruangan / Kendaraan / GOR tabs. */
  leading?: React.ReactNode;
  /** Controls placed on the right of the header row, e.g. the faculty filter. */
  toolbar?: React.ReactNode;
  /** Page heading; null when the page already shows it above, e.g. over the type tabs. */
  heading?: string | null;
  /** Drivers for vehicle requests; see ReservationTable. */
  staff?: Staff[];
}

/** "Kelola Reservasi" view for Persetujuan or Riwayat; tab switching lives in the sidebar. */
export function ReservationManagement({
  tipe,
  tab,
  reservations,
  roomCodes,
  buildingNames,
  leading,
  toolbar,
  heading = "Kelola Reservasi",
  staff,
}: ReservationManagementProps) {
  const title = heading ? <h2 className="text-base font-semibold">{heading}</h2> : null;
  // Without type tabs the heading shares the toolbar row, so that row has no empty left half.
  const headerLeading = leading ?? title;

  return (
    <div className="flex flex-col gap-4">
      {leading && title}
      <ReservationTable
        key={tab}
        tipe={tipe}
        tab={tab}
        reservations={reservations}
        roomCodes={roomCodes}
        buildingNames={buildingNames}
        staff={staff}
        headerLeading={headerLeading}
        headerToolbar={toolbar}
      />
    </div>
  );
}
