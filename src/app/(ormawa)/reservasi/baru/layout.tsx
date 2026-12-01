import { ORMAWA_ROUTES } from "@/modules/ormawa/routes";
import { ReservationTypeBreadcrumb } from "@/shared/reservation-form/ReservationTypeBreadcrumb";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col gap-2">
      <ReservationTypeBreadcrumb
        rootHref={ORMAWA_ROUTES.dashboard}
        parentHref={ORMAWA_ROUTES.createReservation}
        parentLabel="Buat Reservasi"
      />
      {children}
    </div>
  );
}
