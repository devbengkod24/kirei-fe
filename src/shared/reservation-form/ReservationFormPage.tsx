import type { AdminScope } from "@/shared/admin-scope";
import type { ReservationOwner } from "@/shared/reservation-store/reservationStore";
import type { ReservationType } from "@/types/reservation";
import type { BookingMode } from "./bookingMode";
import { getRoomReservationOptions, getSportsHallReservationOptions, getVehicleReservationOptions } from "./getReservationOptions";
import type { ReservationLinks } from "./ReservationSubmitDialog";
import { RoomReservationForm } from "./RoomReservationForm";
import { SportsHallReservationForm } from "./SportsHallReservationForm";
import { VehicleReservationForm } from "./VehicleReservationForm";

export interface ReservationFormPageProps {
  tipe: ReservationType;
  requester: { name: string; fakultasId: string | null };
  /** Faculty limit applied to the room list when called for a faculty admin. */
  scope?: AdminScope;
  /**
   * The signed-in user. When set, a sent request is kept in the demo store: waiting for approval,
   * or approved right away in a mode that needs none (Reservasi Internal).
   */
  owner?: ReservationOwner;
  /** For admins later: allows picking a booked room. Only applies to `ruangan`. */
  canUseBookedSlot?: boolean;
  /** "request_without_letter": no letter step and no drafts; "request_without_draft": letter required, no drafts. */
  mode?: BookingMode;
  purposePlaceholder?: string;
  fitClassName?: string;
  links: ReservationLinks;
}

/**
 * Booking form for one reservation type. Each type has its own layout from Figma; they share
 * the summary dialog, letter upload, validation pieces, and submit flow.
 */
export async function ReservationFormPage({
  tipe,
  requester,
  owner,
  scope,
  canUseBookedSlot = false,
  mode,
  purposePlaceholder,
  fitClassName,
  links,
}: ReservationFormPageProps) {
  switch (tipe) {
    case "ruangan": {
      const options = await getRoomReservationOptions(scope);
      return (
        <RoomReservationForm
          {...options}
          requester={requester}
          owner={owner}
          canUseBookedSlot={canUseBookedSlot}
          mode={mode}
          purposePlaceholder={purposePlaceholder}
          fitClassName={fitClassName}
          links={links}
        />
      );
    }
    case "gor": {
      const options = await getSportsHallReservationOptions(scope);
      return (
        <SportsHallReservationForm
          hall={options.hall}
          halls={options.halls}
          bookings={options.bookings}
          now={options.now}
          allowLiveHalls={!scope}
          requester={requester}
          owner={owner}
          mode={mode}
          links={links}
        />
      );
    }
    case "kendaraan": {
      const options = await getVehicleReservationOptions();
      return <VehicleReservationForm {...options} requester={requester} owner={owner} mode={mode} links={links} />;
    }
  }
}
