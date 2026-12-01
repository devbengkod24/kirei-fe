import { ReservationFormPage } from "@/shared/reservation-form/ReservationFormPage";
import type { ReservationOwner } from "@/shared/reservation-store/reservationStore";
import type { ReservationType } from "@/types/reservation";
import { reservationsRoute } from "../routes";

export interface InternalReservationFormProps {
  tipe: ReservationType;
  /** The signed-in admin; the booking is kept in the demo store as approved. */
  owner: ReservationOwner;
}

/** Admin universitas books for the campus: any building (no scope limit), the GOR, or a vehicle trip. */
export async function InternalReservationForm({ tipe, owner }: InternalReservationFormProps) {
  return (
    <ReservationFormPage
      tipe={tipe}
      requester={{ name: owner.name, fakultasId: null }}
      owner={owner}
      mode="internal"
      purposePlaceholder="Contoh: Rapat pimpinan universitas"
      // The breadcrumb and secretariat notice above take about 6.6rem more than the admin gedung page.
      fitClassName="lg:h-[calc(100dvh-14rem)]"
      links={{ history: reservationsRoute(tipe, "riwayat"), historyLabel: "Buka Kelola Reservasi" }}
    />
  );
}
