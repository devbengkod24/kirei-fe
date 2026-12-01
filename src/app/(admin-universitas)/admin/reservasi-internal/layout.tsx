import { ADMIN_UNIVERSITAS_ROUTES } from "@/modules/admin-universitas/routes";
import { ReservationTypeBreadcrumb } from "@/shared/reservation-form/ReservationTypeBreadcrumb";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col gap-3">
      <ReservationTypeBreadcrumb
        rootHref={ADMIN_UNIVERSITAS_ROUTES.dashboard}
        parentHref={ADMIN_UNIVERSITAS_ROUTES.internalReservation}
        parentLabel="Reservasi Internal"
      />
      <p className="rounded-md border border-primary-tint-border bg-primary-soft px-4 py-3 text-xs text-primary">
        Reservasi pihak universitas diproses langsung oleh sekretariat. Pemesanan dari halaman ini langsung berstatus
        Disetujui tanpa alur persetujuan biasa.
      </p>
      {children}
    </div>
  );
}
